import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  comment: string | null;
  title?: string;
};

const parseUserComment = (comment: string) => {
  const questionMatch = comment.match(
    /\n\s*Question:\s*([\s\S]*?)(?=\n\s*Domain:|$)/i,
  );
  const domainMatch = comment.match(/\n\s*Domain:\s*([^\n]+)/i);
  const userComment = comment
    .replace(/\n\s*Question:\s*[\s\S]*$/i, "")
    .trim();

  return {
    userComment: userComment || comment.trim(),
    question: questionMatch?.[1]?.trim() || "",
    domain: domainMatch?.[1]?.trim() || "",
  };
};

const TicketsCommentDialog = ({
  open,
  onOpenChange,
  comment,
  title = "User Comment",
}: Props) => {
  if (!comment) return null;

  const parsedComment =
    title === "User Comment" ? parseUserComment(comment) : null;
  const displayComment = parsedComment?.userComment || comment;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <VisuallyHidden>
          <DialogDescription>Reported problem comment</DialogDescription>
        </VisuallyHidden>

        <div className="space-y-4 text-sm text-paragraph leading-relaxed">
          <p className="whitespace-pre-wrap">{displayComment}</p>

          {parsedComment?.question && (
            <div>
              <p className="font-semibold text-Primary-Font">Question</p>
              <p className="whitespace-pre-wrap">{parsedComment.question}</p>
            </div>
          )}

          {parsedComment?.domain && (
            <div>
              <p className="font-semibold text-Primary-Font">Domain</p>
              <p>{parsedComment.domain}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TicketsCommentDialog;
