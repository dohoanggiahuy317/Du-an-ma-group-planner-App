import { db, demo, type useSync } from "./sync";
import { Ghost } from "./Art";
export default function Login({ sync }: { sync: ReturnType<typeof useSync> }) {
  const { message } = sync;
  return (
    <div className="center">
      <section className="login pane">
        <Ghost size={102} hat="helmet" />
        <h1>Dự án ma</h1>
        <p>
          Lưu ý tưởng, chọn hoạt động và hẹn lịch với bạn bè ở nhiều múi giờ.
        </p>

        {db ? (
          <button
            className="primary"
            onClick={async () => {
              const { error } = await db!.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: location.origin + "/" },
              });
              if (error) sync.tell(error);
            }}
          >
            Đăng nhập với Google
          </button>
        ) : (
          <p>
            {demo
              ? "Không thể kết nối máy chủ thử nghiệm."
              : "Chưa kết nối Supabase. Cần cấu hình ứng dụng để đăng nhập."}
          </p>
        )}
        {message && (
          <button className="chip" onClick={() => location.reload()}>
            Tải lại
          </button>
        )}
        {message}
        <a className="privacyLink" href="/privacy.html">
          Chính sách quyền riêng tư
        </a>
      </section>
    </div>
  );
}
