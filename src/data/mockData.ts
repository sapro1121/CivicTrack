import { Issue } from "@/components/IssueCard";

export const mockIssues: Issue[] = [
  {
    id: "1",
    title: "Streetlight not working on Main Street",
    description: "The streetlight near the intersection has been out for several days, creating safety concerns for pedestrians at night.",
    category: "Street Lighting",
    status: "pending",
    location: "Main St & 5th Ave",
    date: "Jan 25, 2025",
    reportedBy: "John Doe",
    image: "https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=400&h=300&fit=crop"
  },
  {
    id: "2",
    title: "Pothole on main road",
    description: "Large pothole causing damage to vehicles and creating hazardous driving conditions on the main road.",
    category: "Road Maintenance", 
    status: "in-progress",
    location: "Central Avenue",
    date: "Jan 23, 2025",
    reportedBy: "Jane Smith",
    image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop"
  },
  {
    id: "3",
    title: "Garbage not collected for 3 days",
    description: "Trash bins haven't been emptied in our neighborhood for the past three days, causing odor and attracting pests.",
    category: "Waste Management",
    status: "resolved",
    location: "Oak Street",
    date: "Jan 20, 2025",
    reportedBy: "Mike Johnson",
    image: "https://images.unsplash.com/photo-1586241544465-943ce1b51af9?w=400&h=300&fit=crop"
  },
  {
    id: "4",
    title: "Broken sidewalk needs repair",
    description: "Cracked and uneven sidewalk creating accessibility issues and safety hazards for pedestrians.",
    category: "Sidewalk Repair",
    status: "pending",
    location: "Pine Street",
    date: "Jan 24, 2025",
    reportedBy: "Sarah Wilson"
  },
  {
    id: "5",
    title: "Graffiti on public building",
    description: "Vandalism on the side of the community center building that needs to be cleaned or painted over.",
    category: "Vandalism",
    status: "in-progress",
    location: "Community Center",
    date: "Jan 22, 2025",
    reportedBy: "David Brown"
  },
  {
    id: "6",
    title: "Traffic light malfunction",
    description: "Traffic light stuck on red in all directions causing traffic backup during rush hour.",
    category: "Traffic Signals",
    status: "resolved",
    location: "Broadway & 1st St",
    date: "Jan 21, 2025",
    reportedBy: "Lisa Chen"
  },
  {
    id: "7",
    title: "Park bench vandalized",
    description: "Public bench in the park has been damaged and needs replacement or repair.",
    category: "Parks & Recreation",
    status: "pending",
    location: "Central Park",
    date: "Jan 26, 2025",
    reportedBy: "Tom Anderson"
  },
  {
    id: "8",
    title: "Noise complaint - construction",
    description: "Construction work starting too early in the morning disturbing residents in violation of city ordinances.",
    category: "Noise",
    status: "closed",
    location: "Residential Area",
    date: "Jan 19, 2025",
    reportedBy: "Emily Davis"
  }
];

export const categories = [
  "Street Lighting",
  "Road Maintenance",
  "Waste Management", 
  "Sidewalk Repair",
  "Vandalism",
  "Traffic Signals",
  "Parks & Recreation",
  "Noise",
  "Water & Sewer",
  "Public Safety"
];

export const statuses = ["all", "pending", "in-progress", "resolved", "closed"];