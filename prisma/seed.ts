import { PrismaClient, Prisma, Role, LeaveStatus, LeaveType } from '@/app/generated/prisma/client'
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from 'bcryptjs'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  console.log('🌱 Starting database seed...')

  // ═══════════════════════════════════════════════════════════
  // 1. CREATE ADMIN USER
  // ═══════════════════════════════════════════════════════════
  console.log('👑 Creating admin user...')
  
  const adminPassword = await bcrypt.hash('admin123', 10)
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: {
      email: 'admin@company.com',
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  })
  
  console.log('✅ Admin created:', admin.email)

  // ═══════════════════════════════════════════════════════════
  // 2. CREATE DEPARTMENTS
  // ═══════════════════════════════════════════════════════════
  console.log('🏢 Creating departments...')
  
  const departments = [
    { name: 'IT', description: 'Information Technology' },
    { name: 'HR', description: 'Human Resources' },
    { name: 'Sales', description: 'Sales and Marketing' },
    { name: 'Marketing', description: 'Marketing and Communications' },
  ]

  const createdDepartments = await Promise.all(
    departments.map((dept) =>
      prisma.department.upsert({
        where: { name: dept.name },
        update: {},
        create: dept,
      })
    )
  )
  
  console.log(`✅ Created ${createdDepartments.length} departments`)

  // ═══════════════════════════════════════════════════════════
  // 3. CREATE MANAGERS (ONE PER DEPARTMENT)
  // ═══════════════════════════════════════════════════════════
  console.log('👔 Creating managers...')
  
  const managerPassword = await bcrypt.hash('manager123', 10)
  
  const managersData = [
    { firstName: 'John', lastName: 'Smith', email: 'john.smith@company.com', dept: 'IT', phone: '+1234567890' },
    { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.johnson@company.com', dept: 'HR', phone: '+1234567891' },
    { firstName: 'Michael', lastName: 'Williams', email: 'michael.williams@company.com', dept: 'Sales', phone: '+1234567892' },
    { firstName: 'Emily', lastName: 'Brown', email: 'emily.brown@company.com', dept: 'Marketing', phone: '+1234567893' },
  ]

  for (const managerData of managersData) {
    // Find department
    const department = createdDepartments.find(d => d.name === managerData.dept)
    if (!department) continue

    // Create user
    const managerUser = await prisma.user.upsert({
      where: { email: managerData.email },
      update: {},
      create: {
        email: managerData.email,
        password: managerPassword,
        role: Role.MANAGER,
        isActive: true,
      },
    })

    // Create manager profile
    await prisma.managerProfile.upsert({
      where: { userId: managerUser.id },
      update: {},
      create: {
        firstName: managerData.firstName,
        lastName: managerData.lastName,
        phone: managerData.phone,
        userId: managerUser.id,
        departmentId: department.id,
      },
    })

    console.log(`✅ Manager created: ${managerData.firstName} ${managerData.lastName} (${managerData.dept})`)
  }

  // Get all managers for employee assignment
  const managers = await prisma.managerProfile.findMany({
    include: { department: true },
  })

  // ═══════════════════════════════════════════════════════════
  // 4. CREATE EMPLOYEES (5 PER DEPARTMENT = 20 TOTAL)
  // ═══════════════════════════════════════════════════════════
  console.log('👨‍💼 Creating employees...')
  
  const employeePassword = await bcrypt.hash('employee123', 10)
  
  const employeeNames = [
    // IT Department
    { firstName: 'Alice', lastName: 'Anderson', position: 'Software Engineer', dept: 'IT' },
    { firstName: 'Bob', lastName: 'Baker', position: 'DevOps Engineer', dept: 'IT' },
    { firstName: 'Charlie', lastName: 'Chen', position: 'Frontend Developer', dept: 'IT' },
    { firstName: 'Diana', lastName: 'Davis', position: 'Backend Developer', dept: 'IT' },
    { firstName: 'Edward', lastName: 'Evans', position: 'QA Engineer', dept: 'IT' },
    
    // HR Department
    { firstName: 'Fiona', lastName: 'Foster', position: 'HR Specialist', dept: 'HR' },
    { firstName: 'George', lastName: 'Garcia', position: 'Recruiter', dept: 'HR' },
    { firstName: 'Hannah', lastName: 'Harris', position: 'HR Coordinator', dept: 'HR' },
    { firstName: 'Ian', lastName: 'Ingram', position: 'Training Manager', dept: 'HR' },
    { firstName: 'Julia', lastName: 'Jackson', position: 'Benefits Specialist', dept: 'HR' },
    
    // Sales Department
    { firstName: 'Kevin', lastName: 'King', position: 'Sales Representative', dept: 'Sales' },
    { firstName: 'Laura', lastName: 'Lee', position: 'Account Manager', dept: 'Sales' },
    { firstName: 'Mark', lastName: 'Martinez', position: 'Sales Director', dept: 'Sales' },
    { firstName: 'Nancy', lastName: 'Nelson', position: 'Business Development', dept: 'Sales' },
    { firstName: 'Oliver', lastName: 'Olson', position: 'Sales Analyst', dept: 'Sales' },
    
    // Marketing Department
    { firstName: 'Patricia', lastName: 'Parker', position: 'Content Writer', dept: 'Marketing' },
    { firstName: 'Quinn', lastName: 'Quinn', position: 'Social Media Manager', dept: 'Marketing' },
    { firstName: 'Rachel', lastName: 'Rodriguez', position: 'SEO Specialist', dept: 'Marketing' },
    { firstName: 'Steven', lastName: 'Smith', position: 'Graphic Designer', dept: 'Marketing' },
    { firstName: 'Tina', lastName: 'Taylor', position: 'Marketing Analyst', dept: 'Marketing' },
  ]

  let employeeCounter = 1

  for (const empData of employeeNames) {
    // Find manager for this department
    const manager = managers.find(m => m.department.name === empData.dept)
    if (!manager) continue

    const employeeCode = `EMP${String(employeeCounter).padStart(3, '0')}`
    const email = `${empData.firstName.toLowerCase()}.${empData.lastName.toLowerCase()}@company.com`

    // Create user
    const employeeUser = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        password: employeePassword,
        role: Role.EMPLOYEE,
        isActive: true,
      },
    })

    // Random salary between 40k - 80k
    const salary = Math.floor(Math.random() * 40000) + 40000

    // Create employee profile
    const employee = await prisma.employeeProfile.upsert({
      where: { userId: employeeUser.id },
      update: {},
      create: {
        firstName: empData.firstName,
        lastName: empData.lastName,
        phone: `+123456${String(employeeCounter).padStart(4, '0')}`,
        employeeCode,
        position: empData.position,
        salary,
        dateOfBirth: new Date(1990 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        address: `${employeeCounter} Main St, City`,
        hireDate: new Date(2020 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 12), 1),
        userId: employeeUser.id,
        departmentId: manager.departmentId,
        managerId: manager.id,
      },
    })

    // ─────────────────────────────────────────────────────────
    // Create Leave Balance for 2024
    // ─────────────────────────────────────────────────────────
    await prisma.leaveBalance.upsert({
      where: {
        employeeId_year: {
          employeeId: employee.id,
          year: 2024,
        },
      },
      update: {},
      create: {
        employeeId: employee.id,
        year: 2024,
        annualTotal: 20,
        annualUsed: Math.floor(Math.random() * 5), // Used 0-5 days
        annualRemaining: 20 - Math.floor(Math.random() * 5),
        sickTotal: 10,
        sickUsed: Math.floor(Math.random() * 3),
        sickRemaining: 10 - Math.floor(Math.random() * 3),
        personalTotal: 5,
        personalUsed: Math.floor(Math.random() * 2),
        personalRemaining: 5 - Math.floor(Math.random() * 2),
      },
    })

    // ─────────────────────────────────────────────────────────
    // Create Sample Payroll (Last 3 months)
    // ─────────────────────────────────────────────────────────
    const currentDate = new Date()
    for (let i = 0; i < 3; i++) {
      const month = currentDate.getMonth() - i
      const year = currentDate.getFullYear()
      
      const bonus = Math.random() > 0.7 ? Math.floor(Math.random() * 2000) : 0
      const deductions = Math.floor(Math.random() * 500) + 200
      const netSalary = salary / 12 + bonus - deductions

      await prisma.payroll.upsert({
        where: {
          employeeId_month_year: {
            employeeId: employee.id,
            month: month <= 0 ? month + 12 : month,
            year: month <= 0 ? year - 1 : year,
          },
        },
        update: {},
        create: {
          employeeId: employee.id,
          month: month <= 0 ? month + 12 : month,
          year: month <= 0 ? year - 1 : year,
          baseSalary: salary / 12,
          bonus,
          deductions,
          netSalary,
          isPaid: true,
          paidAt: new Date(year, month, 25),
        },
      })
    }

    // ─────────────────────────────────────────────────────────
    // Create Sample Time Tracking (Last 5 working days)
    // ─────────────────────────────────────────────────────────
    for (let i = 0; i < 5; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i - 1)
      
      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue

      const clockInHour = 8 + Math.floor(Math.random() * 2)
      const clockIn = new Date(date)
      clockIn.setHours(clockInHour, Math.floor(Math.random() * 60), 0)

      const clockOut = new Date(clockIn)
      clockOut.setHours(clockInHour + 8 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60), 0)

      const hoursWorked = (clockOut.getTime() - clockIn.getTime()) / 1000 / 60 / 60

      await prisma.timeTracking.create({
        data: {
          employeeId: employee.id,
          date: date,
          clockIn,
          clockOut,
          hoursWorked: parseFloat(hoursWorked.toFixed(2)),
        },
      })
    }

    console.log(`✅ Employee created: ${empData.firstName} ${empData.lastName} (${employeeCode}) - ${empData.dept}`)
    employeeCounter++
  }

  // ═══════════════════════════════════════════════════════════
  // 5. CREATE SAMPLE LEAVE REQUESTS
  // ═══════════════════════════════════════════════════════════
  console.log('📝 Creating sample leave requests...')
  
  const allEmployees = await prisma.employeeProfile.findMany({
    include: { manager: true },
  })

  // Create 10 sample leave requests with different statuses
  for (let i = 0; i < 10 && i < allEmployees.length; i++) {
    const employee = allEmployees[i]
    const startDate = new Date()
    startDate.setDate(startDate.getDate() + Math.floor(Math.random() * 30) + 1)
    const endDate = new Date(startDate)
    endDate.setDate(endDate.getDate() + Math.floor(Math.random() * 5) + 1)

    const statuses = [LeaveStatus.PENDING, LeaveStatus.MANAGER_APPROVED, LeaveStatus.APPROVED, LeaveStatus.REJECTED]
    const status = statuses[i % statuses.length]

    await prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        leaveType: i % 3 === 0 ? LeaveType.ANNUAL : i % 3 === 1 ? LeaveType.SICK : LeaveType.PERSONAL,
        startDate,
        endDate,
        reason: `Sample leave request ${i + 1}`,
        status,
        managerApproverId: status !== LeaveStatus.PENDING ? employee.managerId : null,
        managerApprovedAt: status !== LeaveStatus.PENDING ? new Date() : null,
        adminApprovedAt: status === LeaveStatus.APPROVED ? new Date() : null,
      },
    })
  }

  console.log('✅ Created 10 sample leave requests')

  // ═══════════════════════════════════════════════════════════
  // SEED COMPLETE
  // ═══════════════════════════════════════════════════════════
  console.log('\n🎉 Database seed completed successfully!\n')
  console.log('📊 Summary:')
  console.log('  - 1 Admin user')
  console.log('  - 4 Departments')
  console.log('  - 4 Managers')
  console.log('  - 20 Employees')
  console.log('  - Leave balances, payrolls, time tracking, and leave requests\n')
  console.log('🔑 Login Credentials:')
  console.log('  Admin:    admin@company.com / admin123')
  console.log('  Manager:  john.smith@company.com / manager123')
  console.log('  Employee: alice.anderson@company.com / employee123\n')
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })