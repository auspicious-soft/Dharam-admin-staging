import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/dialogs/ConfirmDialog";
import RatingsReviewsDialog from "@/components/RatingsReviews/RatingsReviewsDialog";
import { BinMinusIn, EditPencil } from "iconoir-react";
import StarFilled from "@/assets/star-filled.png";
import StarEmpty from "@/assets/star-empty.png";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import {
  ratingsApi,
  RatingItem,
  RatingsPagination,
} from "@/components/RatingsReviews/ratingsReviews.api";
import { RatingsReviewsType } from "@/components/RatingsReviews/ratingsReviewsType";
import { toast } from "sonner";

const LIMIT = 10;

const formatSubmittedDate = (value?: string): string => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const RatingsReviews: React.FC = () => {
  const [selectedCourse, setSelectedCourse] = useState("");
  const [reviewsDialogOpen, setReviewsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedReviews, setSelectedReviews] =
    useState<RatingsReviewsType | null>(null);

  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [pagination, setPagination] = useState<RatingsPagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const mapToReviewType = (item: RatingItem): RatingsReviewsType => ({
    id: item._id,
    rating: item.stars,
    review: item.feedback,
    personName: item.userName,
    companyName: item.company,
    position: item.title,
    source: item.source,
    userId: item.courseId,
  });

  const fetchRatings = useCallback(async (page: number, courseId: string) => {
    setLoading(true);

    try {
      const res = await ratingsApi.getRatings({
        page,
        limit: LIMIT,
        courseId,
      });

      if (res.success) {
        setRatings(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load ratings.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(1);

    if (courseId) {
      fetchRatings(1, courseId);
    } else {
      setRatings([]);
      setPagination(null);
    }
  };

  useEffect(() => {
    if (selectedCourse) {
      fetchRatings(currentPage, selectedCourse);
    }
  }, [currentPage]);

  const handleAdd = () => {
    setSelectedReviews(null);
    setReviewsDialogOpen(true);
  };

  const handleEdit = (item: RatingItem) => {
    setSelectedReviews(mapToReviewType(item));
    setReviewsDialogOpen(true);
  };

  const handleDeleteClick = (item: RatingItem) => {
    setSelectedReviews(mapToReviewType(item));
    setDeleteDialogOpen(true);
  };

  const onDelete = async () => {
    if (!selectedReviews) return;

    setDeleteLoading(true);

    try {
      const res = await ratingsApi.deleteRating(selectedReviews.id);

      if (res.success) {
        toast.success("Review deleted successfully.");
        fetchRatings(currentPage, selectedCourse);
      }

      setDeleteDialogOpen(false);
      setSelectedReviews(null);
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete review.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDialogSuccess = () => {
    fetchRatings(currentPage, selectedCourse);
  };

  return (
    <div className="flex flex-col gap-4">

      {/* Header */}
      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="text-2xl font-bold w-full lg:w-auto">
          Ratings & Reviews
        </h2>

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <CourseSelect value={selectedCourse} onChange={handleCourseChange} />

          <Button variant="secondary" className="h-[44px]" onClick={handleAdd}>
            Add A Review
          </Button>
        </div>
      </div>

      {loading && <p className="text-sm">Loading reviews...</p>}

      {!loading && selectedCourse && ratings.length === 0 && (
        <p className="text-sm">No reviews found.</p>
      )}

      {!loading && ratings.length > 0 && (
        <div className="flex flex-col gap-[10px]">
          {ratings.map((review) => (
            <div key={review._id} className="rounded-xl bg-[#EEF5FF] p-4">

              <div className="flex justify-between mb-4">

                <div className="flex gap-2 star-custom">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <img
                      key={star}
                      src={star <= review.stars ? StarFilled : StarEmpty}
                      className="w-[34px] h-[34px]"
                    />
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button size="icon" onClick={() => handleEdit(review)}>
                    <EditPencil className="w-3 h-3" />
                  </Button>

                  <Button
                    size="icon"
                    variant="destructive"
                    onClick={() => handleDeleteClick(review)}
                  >
                    <BinMinusIn />
                  </Button>
                </div>
              </div>

              <p className="text-sm leading-[28px]">{review.feedback}</p>

              <div className="flex justify-between mt-3">

                <div>
                  <p className="font-bold">{review.userName}</p>
                  <p className="text-sm">{review.company}</p>
                  <p className="text-sm">{review.title}</p>
                </div>

                <div className="text-right">
                  <p className="text-sm">User Id: {review.courseId}</p>
                  <p className="text-sm">
                    Submitted Date: {formatSubmittedDate(review.createdAt)}
                  </p>
                  <p className="underline text-sm">{review.source}</p>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center gap-3 mt-3 items-center ">

          <Button
            size="sm"
            disabled={!pagination.previous}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <Button
            size="sm"
            disabled={!pagination.next}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </Button>

        </div>
      )}

      <RatingsReviewsDialog
        open={reviewsDialogOpen}
        setOpen={setReviewsDialogOpen}
        editData={selectedReviews}
        onSuccess={handleDialogSuccess}
      />

<ConfirmDialog
  open={deleteDialogOpen}
  title="Delete Review?"
  description="Are you sure you want to delete this review?"
  onCancel={() => setDeleteDialogOpen(false)}
  onConfirm={onDelete}
/>
    </div>
  );
};

export default RatingsReviews;
