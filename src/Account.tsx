import { useRef, useState } from "react";
import { LogOut, Trash2 } from "lucide-react";
import { db, actor } from "./sync";
type Impact = {
  account: string;
  solo: { id: string; title: string }[];
  transfer: string[];
  blocked: string[];
};
export default function Account({
  email,
  userId,
}: {
  email: string;
  userId: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [impact, setImpact] = useState<Impact>(),
    [input, setInput] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const matches = !!email && input.trim().toLowerCase() === email.toLowerCase();
  async function logout(deleted = false) {
    sessionStorage.removeItem("ma.project." + actor);
    if (deleted) {
      sessionStorage.removeItem("invite");
      for (const k of Object.keys(sessionStorage))
        if (k.startsWith("ma.look." + userId + "."))
          sessionStorage.removeItem(k);
    }
    await db!.auth.signOut({ scope: "local" });
    location.replace("/");
  }
  async function submit(remove = false) {
    if (busy || (remove && (!matches || !impact || impact.blocked.length)))
      return;
    if (!remove) {
      setInput("");
      setImpact(undefined);
      dialog.current?.showModal();
    }
    setBusy(true);
    setError("");
    try {
      const { data, error } = await db!.rpc(
        "delete_my_account",
        remove ? { confirmation: input.trim(), expected: impact } : {},
      );
      if (error)
        throw Error(
          error.code === "P0001"
            ? error.message
            : "Không thể kết nối. Vui lòng thử lại.",
        );
      if (remove && data?.deleted) {
        await logout(true);
        return;
      }
      if (!data || data.account !== userId)
        throw Error("Tài khoản đã thay đổi. Hãy tải lại trang.");
      setImpact(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hãy thử lại.");
      setImpact(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="chip" onClick={() => logout()}>
        <LogOut size={18} />
        Đăng xuất
      </button>
      <button
        className="accountRemove"
        disabled={busy || !email}
        onClick={() => submit()}
      >
        <Trash2 size={18} />
        Xóa tài khoản
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="deleteTitle"
        onCancel={(e) => {
          e.stopPropagation();
          if (busy && impact) e.preventDefault();
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="stack accountConfirm">
          <h2 id="deleteTitle">Xóa tài khoản Dự án ma?</h2>
          <strong>{email}</strong>
          {error && <p role="alert">{error}</p>}
          {!impact && busy && <p>Đang kiểm tra các dự án…</p>}
          {impact &&
            (impact.blocked.length ? (
              <p>
                Hãy cấp quyền Chủ thầu cho một thành viên khác trước khi xóa tài
                khoản. Dự án cần chuyển quyền gồm{" "}
                <b>{impact.blocked.join(", ")}</b>.
              </p>
            ) : (
              <>
                <p>
                  Hồ sơ, tủ đồ, thành tích, đánh giá và các phiên Match, Bốc
                  thăm bạn tham gia sẽ bị xóa vĩnh viễn. Tài khoản Google vẫn
                  được giữ.
                </p>
                {impact.solo.length > 0 && (
                  <p>
                    <b>Dự án sẽ bị xóa vĩnh viễn</b>
                    <br />
                    {impact.solo.map((x) => x.title).join(" · ")}
                  </p>
                )}
                <p>
                  Bạn sẽ rời các dự án chung. Lịch, ghi chú và biên bản vẫn được
                  giữ. Tên bạn trong biên bản sẽ đổi thành “Tài khoản đã xóa”.
                </p>
                {impact.transfer.length > 0 && (
                  <p>
                    Thành viên còn lại sẽ trở thành Chủ thầu ở{" "}
                    <b>{impact.transfer.join(", ")}</b>.
                  </p>
                )}
                <label>
                  Nhập lại email để xác nhận
                  <input
                    type="email"
                    value={input}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={busy}
                  />
                </label>
              </>
            ))}
          <button
            className="chip"
            disabled={busy && !!impact}
            onClick={() => dialog.current?.close()}
          >
            Hủy
          </button>
          {impact && !impact.blocked.length && (
            <button
              className="danger"
              disabled={busy || !matches}
              onClick={() => submit(true)}
            >
              {busy ? "Đang xóa…" : "Xóa vĩnh viễn"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
