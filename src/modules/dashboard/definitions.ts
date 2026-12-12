import type { ComponentType } from "react";
import type { WorkspaceId } from "@/app/workspaces";
import * as w from "./widgets";

export interface DashboardWidget {
  id: string;
  size: "sm" | "md" | "lg";
  component: ComponentType;
}

export interface DashboardDefinition {
  title: string;
  widgets: DashboardWidget[];
}

/** Widgets compose module hooks; they hold no business logic of their own. */
export const dashboards: Record<WorkspaceId, DashboardDefinition> = {
  staff: {
    title: "Staff Dashboard",
    widgets: [
      { id: "balance", size: "sm", component: w.MyBalanceWidget },
      { id: "requests", size: "sm", component: w.MyRequestsWidget },
      { id: "payslips", size: "sm", component: w.MyPayslipsWidget },
    ],
  },
  department: {
    title: "Department Dashboard",
    widgets: [
      { id: "reviews", size: "md", component: w.PendingReviewsWidget },
      { id: "recommendations", size: "md", component: w.PendingRecommendationsWidget },
    ],
  },
  hr: {
    title: "HR Dashboard",
    widgets: [
      { id: "approvals", size: "sm", component: w.PendingApprovalsWidget },
      { id: "organisation", size: "sm", component: w.OrganisationWidget },
      { id: "onboarding", size: "sm", component: w.OnboardingWidget },
    ],
  },
  finance: {
    title: "Finance Dashboard",
    widgets: [
      { id: "pending", size: "sm", component: w.AwaitingApprovalWidget },
      { id: "failed", size: "sm", component: w.FailedBatchesWidget },
      { id: "published", size: "sm", component: w.PublishedBatchesWidget },
      { id: "recent", size: "lg", component: w.RecentBatchesWidget },
    ],
  },
  admin: {
    title: "Setup",
    widgets: [
      { id: "roles", size: "md", component: w.RolesWidget },
      { id: "organisation", size: "sm", component: w.OrganisationWidget },
      { id: "onboarding", size: "md", component: w.OnboardingWidget },
    ],
  },
};
