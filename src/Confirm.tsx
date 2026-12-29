import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Ghost } from "./Art";

type Question = {
  title: string;
  message: string;
  accept: string;
  cancel?: string;
  onAccept: () => void;
};
function ConfirmBox({
  question,
  dismiss,
}: {
  question: Question;
  dismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId(),
    body = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function finish(yes = false) {
    const el = ref.current;
    if (!el?.open) return;
    el.close();
    dismiss();
    if (yes) question.onAccept();
  }
  return createPortal(
    <dialog
      ref={ref}
      className="confirmBox"
      role="alertdialog"
      aria-labelledby={title}
      aria-describedby={body}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        finish();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) finish();
      }}
    >
      <div className="stack">
        <div className="row">
          <Ghost size={52} />
          <h2 id={title}>{question.title}</h2>
        </div>
        <p id={body}>{question.message}</p>
        <div className="confirmActions">
          <button type="button" className="chip" onClick={() => finish()}>
            {question.cancel || "Hủy"}
          </button>
          <button type="button" className="danger" onClick={() => finish(true)}>
            {question.accept}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
export function useConfirm() {
  const [question, ask] = useState<Question>();
  return {
    ask,
    box: question ? (
      <ConfirmBox question={question} dismiss={() => ask(undefined)} />
    ) : null,
  };
}
