"use client";

import { FileText, GitPullRequest, Package } from "lucide-react";
import { ApprovalStack } from "@ordinary/registry/approval-stack";

const queue = [
  {
    id: "release",
    title: "Merge pull request",
    detail: "Fix navigation layout · #128",
    icon: <GitPullRequest size={17} />,
  },
  {
    id: "post",
    title: "Publish release notes",
    detail: "December updates · 3 changes",
    icon: <FileText size={17} />,
  },
  {
    id: "package",
    title: "Ship the new package",
    detail: "Component registry · v0.1.0",
    icon: <Package size={17} />,
  },
];

export function Preview({ swipe, count }: { swipe: boolean; count: number }) {
  return <ApprovalStack items={queue.slice(0, count)} swipe={swipe} />;
}
