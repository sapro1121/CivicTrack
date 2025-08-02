import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface FilterBarProps {
  categories: string[];
  statuses: string[];
  selectedCategory: string;
  selectedStatus: string;
  onCategoryChange: (category: string) => void;
  onStatusChange: (status: string) => void;
}

const statusLabels = {
  all: "All",
  pending: "Pending",
  'in-progress': "In Progress",
  resolved: "Resolved",
  closed: "Closed"
};

export const FilterBar = ({
  categories,
  statuses,
  selectedCategory,
  selectedStatus,
  onCategoryChange,
  onStatusChange
}: FilterBarProps) => {
  return (
    <div className="space-y-4 p-4 bg-card border border-border rounded-lg">
      {/* Categories */}
      <div>
        <h3 className="text-sm font-medium text-foreground mb-2">Categories</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => onCategoryChange("all")}
          >
            All
          </Button>
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              size="sm"
              onClick={() => onCategoryChange(category)}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Status */}
      <div>
        <h3 className="text-sm font-medium text-foreground mb-2">Status</h3>
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <Button
              key={status}
              variant={selectedStatus === status ? "default" : "outline"}
              size="sm"
              onClick={() => onStatusChange(status)}
            >
              {statusLabels[status as keyof typeof statusLabels]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
};