import { useState } from "react";
import { Header } from "@/components/Header";
import { IssueCard } from "@/components/IssueCard";
import { FilterBar } from "@/components/FilterBar";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { mockIssues, categories, statuses } from "@/data/mockData";

export const MyIssues = () => {
  const navigate = useNavigate();
  const [isLoggedIn] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Mock user's issues (showing first 6 as user's issues)
  const myIssues = mockIssues.slice(0, 6);

  const filteredIssues = myIssues.filter(issue => {
    const matchesCategory = selectedCategory === "all" || issue.category === selectedCategory;
    const matchesStatus = selectedStatus === "all" || issue.status === selectedStatus;
    return matchesCategory && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
      <Header isLoggedIn={isLoggedIn} />
      
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Issues</h1>
            <p className="text-muted-foreground">Track and manage your reported issues</p>
          </div>
          <Button onClick={() => navigate("/report")}>
            <Plus className="w-4 h-4 mr-2" />
            Report New Issue
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <FilterBar
              categories={categories}
              statuses={statuses}
              selectedCategory={selectedCategory}
              selectedStatus={selectedStatus}
              onCategoryChange={setSelectedCategory}
              onStatusChange={setSelectedStatus}
            />
          </div>

          {/* Issues Grid */}
          <div className="lg:col-span-3">
            {filteredIssues.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredIssues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg mb-4">No issues found matching your criteria.</p>
                <p className="text-sm text-muted-foreground mb-6">Try adjusting your filters or report a new issue.</p>
                <Button onClick={() => navigate("/report")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Report Your First Issue
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};