import * as React from "react";
import { Megaphone } from "lucide-react";
import Logo from "@/assets/auth-logo.png";

import { NavMain } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  BellNotification,
  BitcoinRotateOut,
  BrightStar,
  DollarCircle,
  EmptyPage,
  HeadsetHelp,
  JournalPage,
  MediaVideo,
  MultiplePagesEmpty,
  OpenBook,
  Page,
  PageMinusIn,
  QuestionMark,
  Strategy,
  TaskList,
  Upload,
  User,
  ViewGrid,
} from "iconoir-react";
import { NavLink } from "react-router-dom";
import { getDefaultAuthenticatedPath, hasAccess } from "@/utils/auth";

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: ViewGrid,
      accessKey: "DASHBOARD",
    },
    {
      title: "Upload Files",
      url: "/upload-files",
      icon: Upload,
      accessKey: "FILE_UPLOAD",
    },
    {
      title: "Users",
      url: "/users",
      icon: User,
      accessKey: "USER",
    },
    {
      title: "Course Introduction",
      url: "/course-introduction",
      icon: OpenBook,
      accessKey: "COURSE_INTRO",
    },
    {
      title: "Lessons & Videos",
      url: "/lessons-videos",
      icon: MediaVideo,
      accessKey: "LESSONS_VIDEOS",
    },
    {
      title: "Domains and Tasks",
      url: "/domains-tasks",
      icon: TaskList,
      accessKey: "DOMAINS_TASKS",
    },
    {
      title: "Questions",
      url: "/questions",
      icon: QuestionMark,
      accessKey: "QUESTIONS",
    },
    {
      title: "Exams",
      url: "/exams",
      icon: JournalPage,
      accessKey: "EXAMS",
    },
    {
      title: "Flash Cards",
      url: "/flash-cards",
      icon: MultiplePagesEmpty,
      accessKey: "FLASH_CARDS",
    },
    {
      title: "Application Support",
      url: "/application-support",
      icon: HeadsetHelp,
      accessKey: "APP_SUPPORT",
    },
    {
      title: "Exam Strategy",
      url: "/exam-strategy",
      icon: Strategy,
      accessKey: "EXAM_STRATEGY",
    },
    {
      title: "Certificates/PDUs",
      url: "/certificates-pdus",
      icon: EmptyPage,
      accessKey: "CERTIFICATES_PDUS",
    },
    {
      title: "Announcements",
      url: "/announcements",
      icon: Megaphone,
      accessKey: "ANNOUNCEMENTS",
    },
    {
      title: "Notifications",
      url: "/notifications",
      icon: BellNotification,
      accessKey: "NOTIFICATIONS",
    },
    {
      title: "Ratings & Reviews",
      url: "/ratings-reviews",
      icon: BrightStar,
      accessKey: "RATING_REVIEWS",
    },
    {
      title: "Support",
      url: "/support",
      icon: HeadsetHelp,
      accessKey: "SUPPORT",
    },
    {
      title: "Courses",
      url: "/courses",
      icon: JournalPage,
      accessKey: "COURSES",
    },
    {
      title: "Subscription Management",
      url: "/subscription-management",
      icon: DollarCircle,
      accessKey: "SUBSCRIPTION_MANAGEMENT",
    },
    {
      title: "Subscriptions Purchased",
      url: "/subscriptions-purchased",
      icon: BitcoinRotateOut,
      accessKey: "SUBSCRIPTION_PURCHASED",
    },
    {
      title: "Mock Exams",
      url: "/mock-exams",
      icon: Page,
      accessKey: "MOCK_EXAM",
    },
    {
      title: "Tickets",
      url: "/tickets",
      icon: PageMinusIn,
      accessKey: "TICKETS",
    },
    {
      title: "User Navigation",
      url: "/userpanelsidebar",
      icon: Page,
      accessKey: "USER_NAVIGATION",
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const filteredNavItems = data.navMain.filter((item) => hasAccess(item.accessKey));

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <NavLink to={getDefaultAuthenticatedPath()} className="flex gap-[10px] items-center">
          <img src={Logo} alt="Logo" className="max-w-[58px]" />
          <div className="justify-start text-[#0a4ba8] text-sm font-bold leading-5">
            vCareProjectManagement
          </div>
        </NavLink>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredNavItems} />
      </SidebarContent>
      {/* <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter> */}
    </Sidebar>
  );
}
