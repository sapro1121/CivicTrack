import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { MapPin, Calendar, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in-progress' | 'resolved' | 'closed';
  location: string;
  date: string;
  reportedBy?: string;
  image?: string;
}

interface IssueCardProps {
  issue: Issue;
}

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

export const IssueCard = ({ issue }: IssueCardProps) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/issue/${issue.id}`);
  };

  return (
    <Card 
      onClick={handleClick}
      className="cursor-pointer hover:shadow-lg transition-all duration-200 hover:-translate-y-1 bg-card"
    >
      {issue.image && (
        <div className="aspect-video overflow-hidden rounded-t-lg">
          <img 
            src={issue.image} 
            alt={issue.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-card-foreground line-clamp-2 flex-1">
            {issue.title}
          </h3>
          <Badge className={`text-xs ${statusColors[issue.status]} shrink-0`}>
            {statusLabels[issue.status]}
          </Badge>
        </div>
        
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {issue.description}
        </p>
        
        <div className="space-y-2">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" />
            <span className="truncate">{issue.location}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              <span>{issue.date}</span>
            </div>
            
            {issue.reportedBy && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <User className="w-3 h-3" />
                <span className="truncate max-w-20">{issue.reportedBy}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="px-4 py-2 bg-muted/30">
        <Badge variant="outline" className="text-xs">
          {issue.category}
        </Badge>
      </CardFooter>
    </Card>
  );
};