"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import Overview, { OverviewData } from "@/components/users/UsersDetails/overview";
import ExamsTable from "@/components/users/UsersDetails/ExamsTab/ExamsTabTable";
import { ExamsColumns } from "@/components/users/UsersDetails/ExamsTab/exams.columns";
import {
  ExamDomainBreakdown,
  ExamsItem,
} from "@/components/users/UsersDetails/ExamsTab/exams.data";
import Certifications, {
  UserCertificationItem,
} from "@/components/users/UsersDetails/CertificationsTab/Certifications";
import ItemPurchasedTable from "@/components/users/UsersDetails/ItemPurchasedTab/ItemPurchasedTable";
import { ItemPurchased } from "@/components/users/UsersDetails/ItemPurchasedTab/ItemPurchased.types";
import ActivityLog, {
  ActivityLogItem,
  ActivityPagination,
} from "@/components/users/UsersDetails/ActivityLogTab/ActivityLog";
import ProfileTab, {
  UserProfileData,
} from "@/components/users/UsersDetails/ProfileTab";
import API from "@/services/api";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const pickNumber = (...values: unknown[]): number | null => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const pickPduNumber = (...values: unknown[]): number | null => {
  for (const value of values) {
    const numericValue = pickNumber(value);
    if (numericValue !== null) {
      return numericValue;
    }

    if (typeof value === "string" && /\bpdus?\b/i.test(value)) {
      const match = value.match(/\d+(?:\.\d+)?/);
      if (match) {
        const parsed = Number(match[0]);
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
    }
  }

  return null;
};

const formatDate = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const formatActivityGraphLabel = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${day}/${month}`;
};

const formatDuration = (value: unknown): string => {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  const seconds = pickNumber(value);
  if (seconds === null || seconds < 0) {
    return "-";
  }

  const wholeSeconds = Math.floor(seconds);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const secs = wholeSeconds % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(secs).padStart(2, "0")}`;
};

const mapScoreBreakdownToDomains = (
  scoreBreakdown: unknown
): ExamDomainBreakdown[] => {
  if (!isRecord(scoreBreakdown)) {
    return [];
  }

  return Object.entries(scoreBreakdown)
    .filter(([, value]) => isRecord(value))
    .map(([domainName, rawValue]) => {
      const value = rawValue as Record<string, unknown>;
      const percentage = pickNumber(value.percentage);
      const correctCount = pickNumber(value.correct);
      const totalCount = pickNumber(value.total);
      const computedPercentage =
        percentage !== null
          ? percentage
          : correctCount !== null && totalCount !== null && totalCount > 0
            ? (correctCount / totalCount) * 100
            : 0;

      return {
        name: domainName,
        percentage: computedPercentage,
        correct:
          correctCount !== null ? Math.max(0, Math.floor(correctCount)) : undefined,
        total:
          totalCount !== null ? Math.max(0, Math.floor(totalCount)) : undefined,
      };
    });
};

const extractExams = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  if (Array.isArray(topData)) {
    return topData;
  }

  if (!isRecord(topData)) {
    return [];
  }

  if (Array.isArray(topData.data)) {
    return topData.data;
  }

  if (Array.isArray(topData.exams)) {
    return topData.exams;
  }

  const nestedData = topData.data;
  if (isRecord(nestedData) && Array.isArray(nestedData.data)) {
    return nestedData.data;
  }

  return [];
};

const mapOverviewRecentExamToRow = (item: unknown, index: number): ExamsItem | null => {
  if (!isRecord(item)) {
    return null;
  }

  const examName = pickString(item.examName, item.name, item.title);
  const createdAt = pickString(item.completedAt);
  const scoreValue = Math.max(0, Math.round(pickNumber(item.score) ?? 0));
  const correct = Math.max(0, Math.floor(pickNumber(item.correct) ?? 0));
  const incorrect = Math.max(0, Math.floor(pickNumber(item.incorrect) ?? 0));
  const unanswered = Math.max(0, Math.floor(pickNumber(item.unanswered) ?? 0));
  const totalQuestions = correct + incorrect + unanswered;
  const score =
    totalQuestions > 0
      ? `${scoreValue}% (${correct}/${totalQuestions})`
      : `${scoreValue}%`;
  const domains = mapScoreBreakdownToDomains(
    item.scoreBreakdown ?? item.scoreBreakDown
  );

  const examItem = isRecord(item.exam) ? item.exam : null;
  const remarks = Array.isArray(examItem?.remarks)
    ? examItem.remarks
        .filter(isRecord)
        .map((entry) => ({
          start: Math.max(0, Math.min(100, pickNumber(entry.start) ?? 0)),
          end: Math.max(0, Math.min(100, pickNumber(entry.end) ?? 0)),
          remarks: pickString(entry.remarks, entry.remark, entry.label) ?? "",
        }))
        .filter((entry) => entry.remarks.trim() !== "")
    : [];

  return {
    id: pickString(item._id, item.id, item.examAttemptId, item.createdAt) ?? `overview-exam-${index}`,
    examName: examName ?? "Untitled Exam",
    courseName: pickString(item.courseName, item.course, item.courseTitle) ?? "-",
    date: formatDate(createdAt),
    timeTaken: formatDuration(item.timeTaken ?? item.timeSpent ?? item.duration),
    attemptNumber: Math.max(1, Math.floor(pickNumber(item.attemptNumber, item.attemptNo) ?? 1)),
    score,
    overallPercentage: scoreValue,
    correct,
    incorrect,
    unanswered,
    domains,
    remarks,
    status: "Completed",
  };
};

const mapOverviewData = (responseData: unknown): OverviewData | null => {
  if (!isRecord(responseData) || !isRecord(responseData.data)) {
    return null;
  }

  const data = responseData.data;
  const rawStatus = pickString(data.status)?.toLowerCase() ?? "";
  const mapEnrollment = (entry: unknown) => {
    if (!isRecord(entry)) {
      return null;
    }

    const planName = pickString(entry.planName, entry.plan, entry.subscriptionPlan);
    const courseName = pickString(entry.courseName, entry.name, entry.title);
    const purchaseDate = pickString(entry.purchaseDate, entry.startDate, entry.createdAt);
    const endDate = pickString(entry.endDate, entry.expiryDate, entry.expiresAt);
    const subscriptionId = pickString(
      entry.subscriptionId,
      entry.subscription_id,
      entry._id,
      entry.id
    );

    if (!planName && !courseName && !purchaseDate && !endDate && !subscriptionId) {
      return null;
    }

    return {
      subscriptionId: subscriptionId ?? undefined,
      planName: planName ?? undefined,
      courseName: courseName ?? undefined,
      purchaseDate: purchaseDate ?? undefined,
      endDate: endDate ?? undefined,
    };
  };

  const coursesEnrolledList = Array.isArray(data.coursesEnrolled)
    ? data.coursesEnrolled
        .map(mapEnrollment)
        .filter((value): value is NonNullable<ReturnType<typeof mapEnrollment>> => value !== null)
    : [];

  const subscriptionDetails = isRecord(data.subscriptionDetails)
    ? data.subscriptionDetails
    : null;
  const subscriptions = subscriptionDetails && Array.isArray(subscriptionDetails.subscriptions)
    ? subscriptionDetails.subscriptions
        .map(mapEnrollment)
        .filter((value): value is NonNullable<ReturnType<typeof mapEnrollment>> => value !== null)
    : [];

  const mappedModules = Array.isArray(data.courseProgress)
    ? data.courseProgress
        .flatMap((courseProgressItem) => {
          if (!isRecord(courseProgressItem) || !Array.isArray(courseProgressItem.modules)) {
            return [];
          }

          return courseProgressItem.modules
            .filter(isRecord)
            .map((moduleItem, moduleIndex) => ({
              id:
                pickString(moduleItem.moduleId, moduleItem._id, moduleItem.id) ??
                `module-${moduleIndex}`,
              title: pickString(moduleItem.moduleName, moduleItem.name, moduleItem.title) ?? "Untitled Module",
              progress: Math.min(
                100,
                Math.max(0, Math.round(pickNumber(moduleItem.percentage, moduleItem.progress) ?? 0))
              ),
            }));
        })
        .filter((moduleItem) => Boolean(moduleItem.title))
    : [];

  const recentExamActivity = Array.isArray(data.recentExamActivity)
    ? data.recentExamActivity.map(mapOverviewRecentExamToRow).filter((item): item is ExamsItem => item !== null)
    : [];
  const progressOverTime = Array.isArray(data.activityGraph)
    ? data.activityGraph
        .filter(isRecord)
        .map((entry) => ({
          label: formatActivityGraphLabel(entry.date),
          value: Math.max(0, Math.round(pickNumber(entry.count, entry.value) ?? 0)),
        }))
        .filter((entry) => entry.label !== "-")
    : [];

  return {
    fullName: pickString(data.fullName, data.name) ?? undefined,
    imageUrl: resolveImageUrl(pickString(data.image, data.avatar, data.profileImage)),
    country: pickString(data.country, data.countryName) ?? undefined,
    countryCode: pickString(data.countryCode, data.phoneCode) ?? undefined,
    phoneNumber: pickString(data.phoneNumber, data.phone, data.mobile) ?? undefined,
    email: pickString(data.email, data.emailAddress) ?? undefined,
    status:
      rawStatus.includes("delete")
        ? "deleted"
        : rawStatus.includes("block") || rawStatus.includes("inactive")
        ? "block"
        : "active",
    coursesEnrolled: coursesEnrolledList.length > 0 ? coursesEnrolledList : undefined,
    subscriptionActiveSince:
      pickString(subscriptionDetails?.activeSince, data.activeSince) ?? undefined,
    subscriptions:
      subscriptions.length > 0 ? subscriptions : coursesEnrolledList.length > 0 ? coursesEnrolledList : undefined,
    modules: mappedModules.length > 0 ? mappedModules : undefined,
    recentExamActivity: recentExamActivity.length > 0 ? recentExamActivity : undefined,
    progressOverTime: progressOverTime.length > 0 ? progressOverTime : undefined,
  };
};

const mapApiExamToRow = (item: unknown, index: number): ExamsItem => {
  if (!isRecord(item)) {
    return {
      id: `exam-${index}`,
      examName: "Untitled Exam",
      courseName: "-",
      date: "-",
      timeTaken: "-",
      attemptNumber: 0,
      score: "-",
      overallPercentage: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
      domains: [],
      status: "Unfinished",
    };
  }

  const examRecord = isRecord(item.exam) ? item.exam : null;

  const examName =
    pickString(
      item.examName,
      item.name,
      item.title,
      examRecord?.name,
      examRecord?.title
    ) ?? "Untitled Exam";
  const courseName = pickString(item.courseName, examRecord?.courseName) ?? "-";

  const attemptNumber = Math.max(
    0,
    Math.floor(
      pickNumber(item.attemptNumber, item.attempt, item.attemptNo, item.attemptCount) ??
        0
    )
  );

  const correct = Math.max(0, Math.floor(pickNumber(item.correct, item.correctAnswers) ?? 0));
  const incorrect = Math.max(
    0,
    Math.floor(pickNumber(item.incorrect, item.wrong, item.incorrectAnswers) ?? 0)
  );
  const unanswered = Math.max(
    0,
    Math.floor(pickNumber(item.unanswered, item.skipped, item.unAnswered) ?? 0)
  );
  const totalQuestions = correct + incorrect + unanswered;

  const percentageValue = pickNumber(
    item.overallPercentage,
    item.percentage,
    item.scorePercentage,
    item.resultPercentage,
    item.score
  );
  const normalizedPercentage =
    percentageValue === null
      ? 0
      : percentageValue <= 1
        ? Math.round(percentageValue * 100)
        : Math.round(percentageValue);

  const domains: ExamDomainBreakdown[] = Array.isArray(item.domainSummary)
    ? item.domainSummary
        .filter(isRecord)
        .map((entry) => {
          const domainCorrect = pickNumber(entry.correct);
          const domainTotal = pickNumber(entry.total);

          return {
            name: pickString(entry.domain, entry.name) ?? "Unknown Domain",
            percentage: pickNumber(entry.successRate, entry.percentage) ?? 0,
            correct:
              domainCorrect !== null
                ? Math.max(0, Math.floor(domainCorrect))
                : undefined,
            total:
              domainTotal !== null
                ? Math.max(0, Math.floor(domainTotal))
                : undefined,
          };
        })
    : [];

  const rawRemarks = Array.isArray(examRecord?.remarks)
    ? examRecord.remarks
    : Array.isArray(item.remarks)
    ? item.remarks
    : [];

  const remarks = Array.isArray(rawRemarks)
    ? rawRemarks
        .filter(isRecord)
        .map((entry) => ({
          start: Math.max(0, Math.min(100, pickNumber(entry.start) ?? 0)),
          end: Math.max(0, Math.min(100, pickNumber(entry.end) ?? 0)),
          remarks: pickString(entry.remarks, entry.remark, entry.label) ?? "",
        }))
        .filter((entry) => entry.remarks.trim() !== "")
    : [];

  const score =
    totalQuestions > 0
      ? `${normalizedPercentage}% (${correct}/${totalQuestions})`
      : `${normalizedPercentage}%`;

  const rawStatus = pickString(item.currentStatus, item.status, item.examStatus)?.toLowerCase() ?? "";
  const completedFlag = item.isCompleted === true || item.completed === true;
  const status: ExamsItem["status"] =
    completedFlag ||
    rawStatus.includes("complete") ||
    rawStatus.includes("completed") ||
    rawStatus.includes("pass") ||
    rawStatus.includes("finish")
      ? "Completed"
      : "Unfinished";

  return {
    id: pickString(item._id, item.id, item.examAttemptId) ?? `exam-${index}`,
    examName,
    courseName,
    date: formatDate(item.completedAt),
    timeTaken: formatDuration(
      item.timeTaken ?? item.timeSpent ?? item.duration ?? item.durationInSeconds
    ),
    attemptNumber,
    score,
    overallPercentage: normalizedPercentage,
    correct,
    incorrect,
    unanswered,
    domains,
    remarks,
    status,
  };
};

const formatStatusLabel = (value: string | null): string => {
  if (!value) {
    return "Active";
  }

  const normalized = value.toLowerCase().replace(/[_-]+/g, " ");
  return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
};

const resolveImageUrl = (image: string | null): string | null => {
  if (!image) {
    return null;
  }

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const bucketBaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH;
  if (bucketBaseUrl && typeof bucketBaseUrl === "string") {
    return `${bucketBaseUrl}${image}`;
  }

  return image;
};

const extractProfile = (responseData: unknown): unknown => {
  if (!isRecord(responseData)) {
    return null;
  }

  if (isRecord(responseData.data)) {
    return responseData.data;
  }

  if (isRecord(responseData.profile)) {
    return responseData.profile;
  }

  return null;
};

const mapApiProfile = (item: unknown): UserProfileData => {
  if (!isRecord(item)) {
    return {
      firstName: "",
      lastName: "",
      email: "",
      countryCode: "",
      phone: "",
      status: "Active",
      image: null,
      imageUrl: null,
    };
  }

  const firstName = pickString(item.firstname, item.firstName, item.first_name) ?? "";
  const lastName = pickString(item.lastname, item.lastName, item.last_name) ?? "";

  return {
    firstName,
    lastName,
    email: pickString(item.email, item.emailAddress) ?? "",
    countryCode: pickString(item.countryCode, item.country_code, item.phoneCode) ?? "",
    phone: pickString(item.phoneNumber, item.phone, item.mobile, item.mobileNumber) ?? "",
    status: formatStatusLabel(pickString(item.status)),
    image: pickString(item.image, item.avatar, item.profileImage, item.photo),
    imageUrl: resolveImageUrl(
      pickString(item.image, item.avatar, item.profileImage, item.photo)
    ),
  };
};

const DEFAULT_ACTIVITY_PAGINATION: ActivityPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const DEFAULT_ACTIVE_TAB = "overview";

const USER_DETAILS_TABS = [
  { value: "overview", label: "Overview" },
  { value: "exams", label: "Exams" },
  { value: "certifications", label: "Certifications" },
  { value: "itemPurchased", label: "Item Purchased" },
  { value: "activityLog", label: "Activity Log" },
  { value: "profile", label: "Profile" },
];

const USER_DETAILS_TAB_VALUES = new Set(
  USER_DETAILS_TABS.map((tab) => tab.value)
);

const getActiveTabStorageKey = (userId: string) =>
  `dharma-admin:user-details:${userId}:active-tab`;

const getSavedActiveTab = (userId: string | undefined): string => {
  if (!userId) {
    return DEFAULT_ACTIVE_TAB;
  }

  try {
    const savedTab = localStorage.getItem(getActiveTabStorageKey(userId));
    return savedTab && USER_DETAILS_TAB_VALUES.has(savedTab)
      ? savedTab
      : DEFAULT_ACTIVE_TAB;
  } catch {
    return DEFAULT_ACTIVE_TAB;
  }
};

const extractActivityPayload = (
  responseData: unknown
): { data: unknown[]; pagination: ActivityPagination } => {
  if (!isRecord(responseData) || !isRecord(responseData.data)) {
    return {
      data: [],
      pagination: DEFAULT_ACTIVITY_PAGINATION,
    };
  }

  const container = responseData.data;
  const rawList = Array.isArray(container.data) ? container.data : [];
  const rawPagination = isRecord(container.pagination) ? container.pagination : {};

  return {
    data: rawList,
    pagination: {
      total: Math.max(0, Math.floor(pickNumber(rawPagination.total) ?? 0)),
      page: Math.max(1, Math.floor(pickNumber(rawPagination.page) ?? 1)),
      limit: Math.max(1, Math.floor(pickNumber(rawPagination.limit) ?? 10)),
      totalPages: Math.max(1, Math.floor(pickNumber(rawPagination.totalPages) ?? 1)),
    },
  };
};

const mapApiActivityItem = (item: unknown, index: number): ActivityLogItem => {
  if (!isRecord(item)) {
    return {
      id: `activity-${index}`,
      type: "UNKNOWN",
      message: "No activity message",
      createdAt: "",
      updatedAt: "",
      userImage: null,
    };
  }

  const userDetails = isRecord(item.userDetails) ? item.userDetails : null;

  return {
    id:
      pickString(item._id, item.id, item.refId, item.examId, item.createdAt) ??
      `activity-${index}`,
    type: pickString(item.type) ?? "UNKNOWN",
    currentStatus: pickString(item.currentStatus, item.status, item.examStatus) ?? undefined,
    message: pickString(item.message) ?? "No activity message",
    createdAt: pickString(item.createdAt) ?? "",
    updatedAt: pickString(item.updatedAt) ?? "",
    score: pickNumber(item.score) ?? undefined,
    correct: pickNumber(item.correct) ?? undefined,
    incorrect: pickNumber(item.incorrect) ?? undefined,
    unanswered: pickNumber(item.unanswered) ?? undefined,
    courseName: pickString(item.courseName) ?? undefined,
    userName: pickString(userDetails?.fullName, userDetails?.name, item.userName) ?? undefined,
    userImage: resolveImageUrl(
      pickString(
        userDetails?.image,
        userDetails?.avatar,
        userDetails?.profileImage,
        item.image,
      ),
    ),
  };
};

const extractCertifications = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  if (Array.isArray(topData)) {
    return topData;
  }

  if (!isRecord(topData)) {
    return [];
  }

  if (Array.isArray(topData.data)) {
    return topData.data;
  }

  if (Array.isArray(topData.certificates)) {
    return topData.certificates;
  }

  const nestedData = topData.data;
  if (isRecord(nestedData) && Array.isArray(nestedData.data)) {
    return nestedData.data;
  }

  return [];
};

const mapApiCertificationItem = (
  item: unknown,
  index: number
): UserCertificationItem => {
  if (!isRecord(item)) {
    return {
      id: `certification-${index}`,
      title: "-",
      subtitle: "-",
      pdus: 0,
      image: null,
      pdfUrl: null,
    };
  }

  const template = isRecord(item.templateId) ? item.templateId : null;
  const templateDefaults =
    template && isRecord(template.defaults) ? template.defaults : null;
  const templateAssets =
    templateDefaults && isRecord(templateDefaults.assets)
      ? templateDefaults.assets
      : null;

  const courseName = pickString(
    templateDefaults?.courseName,
    item.courseName,
    item.name,
    item.title,
    item.certificateName
  );
  const pduValue = pickPduNumber(
    item.totalPDUs,
    templateDefaults?.totalPDUs,
    templateDefaults?.totalPdus,
    item.pdus,
    item.pdu,
    item.pduCount,
    item.totalPdus,
    item.totalPDU,
    item.totalPdu
  );

  return {
    id:
      pickString(
        item._id,
        item.id,
        item.certificateId,
        item.certificate_id,
        item.createdAt
      ) ?? `certification-${index}`,
    title: courseName ?? "-",
    subtitle:
      pickString(item.subtitle, template?.templateName, item.description, item.course) ?? "-",
    pdus: Math.max(0, Math.floor(pduValue ?? 0)),
    image: resolveImageUrl(
      pickString(
        item.certificatePng,
        item.image,
        item.certificateImage,
        item.templateImage,
        item.thumbnail,
        templateAssets?.companyLogo,
        templateAssets?.badgeLogo
      )
    ),
    pdfUrl: resolveImageUrl(
      pickString(item.certificatePdf, item.pdfUrl, item.fileUrl, item.certificateUrl)
    ),
  };
};

const formatItemPurchasedDate = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const year = date.getFullYear();

  return `${month}/${day}/${year}`;
};

const formatPurchaseAmount = (amountValue: unknown, currencyValue: unknown): string => {
  const amount = pickNumber(amountValue);
  if (amount === null || !Number.isFinite(amount)) {
    return "-";
  }

  const formattedAmount = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2);
  const currency = pickString(currencyValue)?.toUpperCase();

  if (!currency || currency === "USD") {
    return `$${formattedAmount}`;
  }

  return `${formattedAmount} ${currency}`;
};

const extractPurchases = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  if (Array.isArray(topData)) {
    return topData;
  }

  if (!isRecord(topData)) {
    return [];
  }

  if (Array.isArray(topData.data)) {
    return topData.data;
  }

  if (Array.isArray(topData.purchases)) {
    return topData.purchases;
  }

  const nestedData = topData.data;
  if (isRecord(nestedData) && Array.isArray(nestedData.data)) {
    return nestedData.data;
  }

  return [];
};

const mapApiPurchaseItem = (item: unknown): ItemPurchased => {
  if (!isRecord(item)) {
    return {
      purchaseId: undefined,
      purchaseType: "-",
      courseName: "-",
      planName: "-",
      mode: "-",
      amount: "-",
      purchaseDate: "-",
      endDate: "-",
      purchasedItem: "-",
      itemType: "-",
      status: "-",
      type: "Paid",
    };
  }

  const modeValue = pickString(item.mode)?.toLowerCase() ?? "";
  const isManual = modeValue === "manual" || modeValue === "mannual";
  const cancelled =
    item.cancelled === true ||
    item.isCancelled === true ||
    (pickString(item.status)?.toLowerCase().includes("cancel") ?? false);
  const itemType = pickString(item.type) ?? "-";
  const purchasedItem =
    pickString(
      item.purchasedItem,
      item.itemPurchased,
      item.planName,
      item.courseName,
      item.name,
      item.title
    ) ?? "-";

  return {
    purchaseId:
      pickString(item.purchaseId, item._id, item.id, item.subscriptionId, item.refId) ??
      undefined,
    purchaseType:
      pickString(
        item.purchaseType,
        item.category,
        item.itemCategory,
        item.purchaseCategory,
        item.kind
      ) ?? "-",
    courseName:
      itemType === "SUBSCRIPTION"
        ? purchasedItem
        : pickString(item.courseName, item.course, item.courseTitle) ?? "-",
    planName: pickString(item.planName, item.plan, item.subscriptionPlan) ?? "-",
    mode: pickString(item.mode) ?? (isManual ? "MANUAL" : "PAID"),
    amount: formatPurchaseAmount(
      item.amount ?? item.amountPaid ?? item.price ?? item.totalPrice ?? item.paidAmount,
      item.currency
    ),
    purchaseDate: formatItemPurchasedDate(
      item.purchaseDate ?? item.purchasedOn ?? item.createdAt ?? item.startDate
    ),
    endDate: formatItemPurchasedDate(
      item.endDate ?? item.expiresOn ?? item.expiryDate ?? item.expiresAt
    ),
    purchasedItem,
    itemType,
    status: pickString(item.status) ?? "-",
    type: isManual ? "Manual" : "Paid",
    cancelled,
  };
};

const UsersDetails = () => {
  const { id: userId } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState(() => getSavedActiveTab(userId));
  const [exams, setExams] = useState<ExamsItem[]>([]);
  const [isExamsLoading, setIsExamsLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [isOverviewLoading, setIsOverviewLoading] = useState(false);
  const [overviewRangeDays, setOverviewRangeDays] = useState<"7" | "15" | "30">("7");
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [isActivityLoading, setIsActivityLoading] = useState(false);
  const [certifications, setCertifications] = useState<UserCertificationItem[]>([]);
  const [isCertificationsLoading, setIsCertificationsLoading] = useState(false);
  const [purchases, setPurchases] = useState<ItemPurchased[]>([]);
  const [isPurchasesLoading, setIsPurchasesLoading] = useState(false);
  const [activityPagination, setActivityPagination] = useState<ActivityPagination>(
    DEFAULT_ACTIVITY_PAGINATION
  );

  useEffect(() => {
    setActiveTab(getSavedActiveTab(userId));
  }, [userId]);

  const handleActiveTabChange = useCallback(
    (nextTab: string) => {
      if (!USER_DETAILS_TAB_VALUES.has(nextTab)) {
        return;
      }

      setActiveTab(nextTab);

      if (!userId) {
        return;
      }

      try {
        localStorage.setItem(getActiveTabStorageKey(userId), nextTab);
      } catch {
        // Ignore storage failures so tab navigation still works.
      }
    },
    [userId]
  );

  const loadPurchases = useCallback(async () => {
    if (!userId) {
      setPurchases([]);
      return;
    }

    try {
      setIsPurchasesLoading(true);

      const response = await API.get("/admin/users-by-id", {
        params: {
          type: "PURCASES",
          userId,
        },
      });

      const purchaseList = extractPurchases(response.data as unknown);
      setPurchases(purchaseList.map(mapApiPurchaseItem));
    } catch (error) {
      setPurchases([]);
      toast.error("Failed to load purchases.");
      console.error("Failed to fetch /admin/users-by-id with type=PURCASES:", error);
    } finally {
      setIsPurchasesLoading(false);
    }
  }, [userId]);

  const columns = useMemo(
    () =>
      ExamsColumns((exam) => {
        console.log("View exam:", exam);
      }),
    [] 
  );

  const handleOverviewStatusChange = async (
    nextStatus: "active" | "block"
  ): Promise<boolean> => {
    if (!userId) {
      return false;
    }

    const apiStatus = nextStatus === "active" ? "ACTIVE" : "BLOCKED";

    try {
      setIsStatusUpdating(true);

      await API.put("/admin/users-by-id", null, {
        params: {
          status: apiStatus,
          userId,
        },
      });

      setOverviewData((prev) => {
        if (!prev) {
          return { status: nextStatus };
        }

        return {
          ...prev,
          status: nextStatus,
        };
      });

      setProfile((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          status: nextStatus === "active" ? "Active" : "Block",
        };
      });

      toast.success(
        nextStatus === "active"
          ? "User activated successfully."
          : "User blocked successfully."
      );
      return true;
    } catch (error) {
      toast.error("Failed to update user status.");
      console.error("Failed to update /admin/users-by-id status:", error);
      return false;
    } finally {
      setIsStatusUpdating(false);
    }
  };

  useEffect(() => {
    if (activeTab !== "overview" || !userId) {
      return;
    }

    let isCancelled = false;

    const loadOverview = async () => {
      try {
        setIsOverviewLoading(true);

        const response = await API.get("/admin/users-by-id", {
          params: {
            type: "OVERVIEW",
            userId,
            days: Number(overviewRangeDays),
          },
        });

        if (isCancelled) {
          return;
        }

        const mappedOverviewData = mapOverviewData(response.data as unknown);
        setOverviewData(mappedOverviewData);
        console.log("Fetched /admin/users-by-id with type=OVERVIEW:", response.data);
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setOverviewData(null);
        toast.error("Failed to load user overview.");
        console.error("Failed to fetch /admin/users-by-id with type=OVERVIEW:", error);
      } finally {
        if (!isCancelled) {
          setIsOverviewLoading(false);
        }
      }
    };

    loadOverview();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, userId, overviewRangeDays]);

  useEffect(() => {
    if (activeTab !== "exams" || !userId) {
      return;
    }

    let isCancelled = false;

    const loadExams = async () => {
      try {
        setIsExamsLoading(true);

        const response = await API.get("/admin/users-by-id", {
          params: {
            type: "EXAMS",
            userId,
          },
        });

        if (isCancelled) {
          return;
        }

        const examList = extractExams(response.data as unknown);
        setExams(examList.map(mapApiExamToRow));
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setExams([]);
        toast.error("Failed to load user exams.");
        console.error("Failed to fetch /admin/users-by-id with type=EXAMS:", error);
      } finally {
        if (!isCancelled) {
          setIsExamsLoading(false);
        }
      }
    };

    loadExams();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, userId]);

  useEffect(() => {
    if (activeTab !== "certifications" || !userId) {
      return;
    }

    let isCancelled = false;

    const loadCertifications = async () => {
      try {
        setIsCertificationsLoading(true);

        const response = await API.get("/admin/users-by-id", {
          params: {
            type: "CERTIFICATES",
            userId,
          },
        });

        if (isCancelled) {
          return;
        }

        const certificationList = extractCertifications(response.data as unknown);
        setCertifications(certificationList.map(mapApiCertificationItem));
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setCertifications([]);
        toast.error("Failed to load certifications.");
        console.error("Failed to fetch /admin/users-by-id with type=CERTIFICATES:", error);
      } finally {
        if (!isCancelled) {
          setIsCertificationsLoading(false);
        }
      }
    };

    loadCertifications();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, userId]);

  useEffect(() => {
    if (activeTab !== "itemPurchased" || !userId) {
      return;
    }

    void loadPurchases();
  }, [activeTab, userId, loadPurchases]);

  useEffect(() => {
    if (activeTab !== "activityLog" || !userId) {
      return;
    }

    let isCancelled = false;

    const loadActivityLog = async () => {
      try {
        setIsActivityLoading(true);

        const response = await API.get("/admin/users-by-id", {
          params: {
            type: "ACTIVITY",
            userId,
            page: activityPagination.page,
            limit: activityPagination.limit,
          },
        });

        if (isCancelled) {
          return;
        }

        const payload = extractActivityPayload(response.data as unknown);
        setActivityLogs(payload.data.map(mapApiActivityItem));
        setActivityPagination(payload.pagination);
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setActivityLogs([]);
        setActivityPagination((prev) => ({
          ...prev,
          total: 0,
          totalPages: 1,
        }));
        toast.error("Failed to load activity log.");
        console.error("Failed to fetch /admin/users-by-id with type=ACTIVITY:", error);
      } finally {
        if (!isCancelled) {
          setIsActivityLoading(false);
        }
      }
    };

    loadActivityLog();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, userId, activityPagination.page, activityPagination.limit]);

  useEffect(() => {
    if (activeTab !== "profile" || !userId) {
      return;
    }

    let isCancelled = false;

    const loadProfile = async () => {
      try {
        setIsProfileLoading(true);

        const response = await API.get("/admin/users-by-id", {
          params: {
            type: "PROFILE",
            userId,
          },
        });

        if (isCancelled) {
          return;
        }

        const profileData = extractProfile(response.data as unknown);
        setProfile(mapApiProfile(profileData));
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setProfile(null);
        toast.error("Failed to load user profile.");
        console.error("Failed to fetch /admin/users-by-id with type=PROFILE:", error);
      } finally {
        if (!isCancelled) {
          setIsProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, userId]);

  return (
    <div className="flex flex-col gap-4"> 
      <ReusableFilterTabs
        value={activeTab}
        defaultValue={DEFAULT_ACTIVE_TAB}
        onValueChange={handleActiveTabChange} 
        tabs={USER_DETAILS_TABS}
      />

      <div className="">
        {activeTab === "overview" &&
          (isOverviewLoading ? (
            <div className="min-h-[260px] rounded-[10px] bg-light-blue flex items-center justify-center">
              <Loader2
                className="h-8 w-8 animate-spin text-primary_blue"
                aria-hidden="true"
              />
              <span className="sr-only">Loading overview...</span>
            </div>
          ) : (
            <Overview
              onViewAll={() => handleActiveTabChange("exams")}
              data={overviewData}
              onStatusChange={handleOverviewStatusChange}
              isStatusUpdating={isStatusUpdating}
              selectedProgressRange={overviewRangeDays}
              onProgressRangeChange={setOverviewRangeDays}
            />
          ))}
        {activeTab === "exams" && (
          <ExamsTable data={exams} columns={columns} isLoading={isExamsLoading} />
        )}
        {activeTab === "certifications" && (
          <Certifications
            data={certifications}
            isLoading={isCertificationsLoading}
          />
        )}
        {activeTab === "itemPurchased" && (
          <ItemPurchasedTable
            data={purchases}
            isLoading={isPurchasesLoading}
            userId={userId}
            onAccessChanged={() => {
              void loadPurchases();
            }}
          />
        )}
           {activeTab === "activityLog" && (
          <ActivityLog
            data={activityLogs}
            pagination={activityPagination}
            isLoading={isActivityLoading}
            onPageChange={(nextPage) =>
              setActivityPagination((prev) => ({
                ...prev,
                page: Math.min(Math.max(1, nextPage), Math.max(1, prev.totalPages || 1)),
              }))
            }
          />
        )}
         {activeTab === "profile" && (
          <ProfileTab
            userId={userId}
            profile={profile}
            isLoading={isProfileLoading}
            onProfileUpdated={setProfile}
          />
        )}
      </div>
    </div>
  );
};

export default UsersDetails;
