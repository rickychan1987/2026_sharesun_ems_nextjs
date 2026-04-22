import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 gap-8">
      <h1 className="text-4xl font-bold">Employee Management System</h1>
      
      <Card className="w-[400px]">
        <CardHeader>
          <CardTitle>shadcn/ui Test</CardTitle>
          <CardDescription>Testing component installation</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button>Click Me</Button>
          <div className="flex gap-2">
            <Badge>Active</Badge>
            <Badge variant="secondary">Pending</Badge>
            <Badge variant="destructive">Rejected</Badge>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}