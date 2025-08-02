import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, MapPin, Calendar, User, Activity } from "lucide-react";
import { mockIssues } from "@/data/mockData";

const statusColors = {
  pending: "bg-status-pending text-black",
  'in-progress': "bg-status-in-progress text-white",
  resolved: "bg-status-resolved text-white",
  closed: "bg-status-closed text-white"
};

const statusLabels = {
  pending: "Pending",
  'in-progress': "In Progress",
  resolved: "Resolved",
  closed: "Closed"
};

// Mock activity timeline
const mockActivity = [
  {
    id: 1,
    date: "Jan 25, 2025 - 10:34 AM",
    action: "Issue reported by user",
    description: "Initial report submitted",
    status: "reported"
  },
  {
    id: 2,
    date: "Jan 25, 2025 - 2:15 PM", 
    action: "Assigned to municipal worker",
    description: "Issue assigned for review",
    status: "assigned"
  },
  {
    id: 3,
    date: "Jan 26, 2025 - 9:30 AM",
    action: "Work in progress",
    description: "Municipal team started working on the issue",
    status: "in-progress"
  }
];

export const IssueDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const issue = mockIssues.find(issue => issue.id === id);

  if (!issue) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Issue Not Found</h1>
          <Button onClick={() => navigate("/")}>Back to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-6">
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Issue Header */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-2xl font-bold mb-2">
                      {issue.title}
                    </CardTitle>
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <Badge className={statusColors[issue.status]}>
                        {statusLabels[issue.status]}
                      </Badge>
                      <Badge variant="outline">{issue.category}</Badge>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    <span>{issue.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{issue.date}</span>
                  </div>
                  {issue.reportedBy && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>{issue.reportedBy}</span>
                    </div>
                  )}
                </div>
              </CardHeader>
              
              <CardContent>
                <p className="text-foreground leading-relaxed">
                  {issue.description}
                </p>
              </CardContent>
            </Card>

            {/* Issue Image */}
            {issue.image && (
              <Card>
                <CardContent className="p-0">
                  <img 
                    src={issue.image} 
                    alt={issue.title}
                    className="w-full h-64 sm:h-80 object-cover rounded-lg"
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status & Location */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Issue Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <div className="mt-1">
                    <Badge className={statusColors[issue.status]}>
                      {statusLabels[issue.status]}
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Category</label>
                  <p className="text-sm text-foreground mt-1">{issue.category}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Location</label>
                  <p className="text-sm text-foreground mt-1">{issue.location}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Reported Date</label>
                  <p className="text-sm text-foreground mt-1">{issue.date}</p>
                </div>
              </CardContent>
            </Card>

            {/* Activity Timeline */}
            <Card>
              <CardHeader>
                <CardTitle>Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockActivity.map((activity, index) => (
                    <div key={activity.id} className="relative">
                      {index !== mockActivity.length - 1 && (
                        <div className="absolute left-2 top-8 bottom-0 w-px bg-border" />
                      )}
                      <div className="flex gap-3">
                        <div className="w-4 h-4 rounded-full bg-primary mt-1 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {activity.action}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {activity.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {activity.date}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};