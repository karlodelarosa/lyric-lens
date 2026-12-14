import {
  Home,
  Calendar,
  List,
  GitBranch,
  Megaphone,
  Music,
  FolderOpen,
  BookOpen,
  Globe,
  Trash2,
} from "lucide-react";
export const navigationGroups = [
  {
    label: "Workspace",
    items: [
      { name: "Dashboard", href: "/", icon: Home },
      { name: "Schedule", href: "/schedule", icon: Calendar },
    ],
  },
  {
    label: "Service preparation",
    items: [
      { name: "Setlists", href: "/setlists", icon: List },
      { name: "Service Flows", href: "/service-flows", icon: GitBranch },
      { name: "Announcements", href: "/announcements", icon: Megaphone },
    ],
  },
  {
    label: "Content library",
    items: [
      { name: "Songs", href: "/songs", icon: Music },
      { name: "Uploaded files", href: "/assets", icon: FolderOpen },
    ],
  },
];
export const liveNav = { name: "Live Mode", href: "/live" };
export const secondaryNavigation = [
  { name: "How to use", href: "/how-to-use", icon: BookOpen },
  { name: "Website", href: "/website", icon: Globe },
  { name: "Trash", href: "/trash", icon: Trash2 },
];
