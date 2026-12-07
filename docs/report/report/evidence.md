# Hồ sơ bằng chứng — DeskHive

Mốc: `main@861b59a71ffc00b30855e38851990705b917c17d`. Các đường dẫn của mã nguồn tính từ gốc kho, số dòng tính từ 1. Các mã dưới đây chỉ dùng để quản lý hồ sơ này, không xuất hiện trong PDF; `path:line` chỉ vị trí trong ảnh chụp nguồn. Mô tả ca kiểm thử ghi điều mà phép thử yêu cầu, không mặc định ca đã đạt.

- [G — cây nguồn, commit, kiểm thử đã chạy](research/evidence-core.md)
- [U — tác nhân sử dụng, yêu cầu, UI, training](research/evidence-ui.md)
- [API — API, vòng đời backend, dữ liệu](research/evidence-api.md)
- [I — nhập liệu, luật Inbox, PDF, tóm tắt và phương án](research/evidence-ingest.md)
- [T — chat, công cụ, Gmail và Calendar](research/evidence-actions.md)
- [D — cài đặt, môi trường, OAuth và lưu trữ](research/evidence-deploy.md)
- [Kiểm kê các định nghĩa ca kiểm thử](research/evidence-tests.md)
- Phân tích thiết kế mở rộng: `backend/app/services/projects.py:9–32`; `backend/app/services/chat_runtime.py:284–333`; `frontend/src/components/CitationMarkdown.tsx:52–79`; `backend/app/services/daily_overview.py:34–86`; `backend/app/services/project_deletion.py:38–98`; `backend/app/api/chat.py:344–390`.
- Phân tích thời gian: `backend/app/schemas/calendar.py:34–115`; `backend/app/services/calendar_workflow.py:191–268,433–465`; `backend/app/integrations/google_calendar.py:276–302,364–375`; `frontend/src/lib/useCalendarReminders.ts:8–43`.
- Phân tích kiểm thử mở rộng đối chiếu [log thực thi](research/pytest-continued.txt#L15-L73) với đầu vào, thứ tự khẳng định và điều kiện dừng trong các ca; kế hoạch nghiệm thu và ngưỡng chất lượng là đề xuất, chưa chạy.

Các tham chiếu `body.tex` được ghi là “bản gốc” dùng mốc dòng trong [ảnh chụp thân báo cáo trước khi mở rộng](research/body-baseline.txt). Địa chỉ email tác giả đã được lược khỏi shortlog lưu kèm.

Nguồn kiểm tra tái lập: [cây ba cấp](research/tree.txt), [danh sách theo dõi](research/tracked.txt), [lịch sử](research/history.txt), [shortlog](research/shortlog.txt), [log pytest mặc định](research/pytest.txt), [log tiếp tục khi lỗi thu thập](research/pytest-continued.txt), [phiên bản gói](research/pytest-packages.txt).

---

## Phạm vi, lịch sử và kiểm chứng thực nghiệm

- [G01] Ảnh chụp cây Git `main` tại `861b59a` có 207 đường dẫn; `git ls-tree -r --name-only HEAD`. Danh mục nguồn và phụ lục A loại trừ `.git`, cây phụ, gói cài đặt, tệp build và dữ liệu cá nhân không theo dõi. `docs/report/report/research/tracked.txt:1-207`; `README.md:1-3,25-29`. Báo cáo và logo nằm ngoài cây commit, đây là tài liệu đầu ra.
- [G02] Danh mục backend: agents, api, config, database, integrations, llm, main, rag, schemas, security, services, static, scripts và tests; phía frontend có public, src/components, data, lib, store, types, utils. Cơ sở để chú thích cây: `docs/report/report/research/tracked.txt:4-110,120-196`; `frontend/package.json:7-13,40-47`; `backend/requirements.txt:1-20`; `backend/Dockerfile:1-17`; `frontend/Dockerfile:1-16`; `docker-compose.yml:1-25`.
- [G03] Hai module embeddings/BGE-M3 và vector store/Qdrant chỉ có TODO; không dùng làm căn cứ để tuyên bố tra cứu vector hoạt động. Compose chỉ có frontend/backend. `backend/app/rag/embeddings.py:1`; `backend/app/rag/vector_store.py:1`; `docker-compose.yml:1-25`; `README.md:25-29`.
- [G04] Bên ngoài runtime, script GRPO nạp hai JSONL lịch và giải pháp, chế độ mock dùng một kết quả giả định để tính reward; câu in về 100% không phải báo cáo đánh giá trên tập độc lập. `training/scripts/train_rl_grpo.py:25-39,49-89`; `docs/report/report/research/tracked.txt:197-207`.
- [G05] Lưu kết quả `git log --reverse --format='%as %h %s' HEAD`, `git shortlog -sne HEAD`: 19 commit đến HEAD, bao gồm commit hợp nhất; 5 danh tính tác giả theo cặp tên/email, không đồng nghĩa 5 sinh viên. Mốc giao diện, thư/digest, workspace, Docker, Gmail triage và các sửa đổi lịch/chat được ghi theo tiêu đề commit, không phải ngày nghiệm thu. `docs/report/report/research/history.txt:1-19`; `docs/report/report/research/shortlog.txt:1-5`.
- [G06] Kiểm thử tái lập trên bản `git archive HEAD backend`, Windows, CPython 3.13.18, gói từ requirements tại thời điểm chạy; đường dẫn tạm thay đổi mỗi lần. Fixture cô lập DB/tokens, tắt poller, dùng local calendar, bỏ credential biến môi trường. `backend/tests/conftest.py:1-24`; `backend/requirements.txt:1-20`. Lệnh lần 1: đặt PYTHONPATH tới backend đã giải nén, chạy `python -m pytest -q <backend>/tests --disable-warnings`: exit 2, `1 warning, 1 error in 3.69s`, dừng thu thập vì không import được `match_folder_rule`. `docs/report/report/research/pytest.txt:3-16`; `backend/tests/test_email_folders_and_digest.py:8-14`. Lần 2 cùng bộ nguồn và môi trường, thêm `--continue-on-collection-errors --tb=line`, exit 1: `13 failed, 124 passed, 261 warnings, 1 error in 14.88s`. Ví dụ lỗi: mong HTTP 200 nhưng nhận 401, stub tham chiếu `app.api.chat.orchestrator` không còn tồn tại. `docs/report/report/research/pytest-continued.txt:14-30,59-73`. Đây không phải tỷ lệ chính xác của LLM, độ phủ mã hay nghiệm thu OAuth thật.
- [G07] Bộ 7 ảnh giao diện chụp qua agent-browser 0.45.0 tại `http://localhost:3000` trong phiên Chromium cô lập, dùng dữ liệu minh họa. Tệp [browser-demo.js](research/browser-demo.js) thay phản hồi API cho tab, chặn các lệnh ghi thật; nhắc lịch và kết quả xung đột là dữ liệu dựng. Ảnh ở `docs/report/report/assets/screens/`; bố trí và chú thích tại `docs/report/report/pages/frontend.tex:81-96`. Không dùng các ảnh để kết luận OAuth, Gmail, Calendar, SQLite hoặc LLM đã được nghiệm thu.

---

## DeskHive – bằng chứng giao diện và giới hạn yêu cầu

Đọc tĩnh cây mã chính, không dùng bản sao worktree, không chạy ứng dụng, build, huấn luyện hay đo hiệu năng. Đường dẫn tính từ gốc kho; số dòng là dòng nguồn. Mã U là khóa truy vết cho mục 1–2 của báo cáo, không phải kết quả kiểm thử.

| Mã | Quan sát có thể đối chiếu | Nguồn (file:line) |
|---|---|---|
| [U01] | Một bản cài/tài khoản cá nhân. Gmail, Calendar, provider AI là hệ thống ngoài; danh sách thành viên thuộc dự án, không phải tài khoản đăng nhập có phân quyền riêng. | `README.md:15-29`; `frontend/src/store/useWorkspaceStore.ts:227-238`, `frontend/src/store/useWorkspaceStore.ts:454-463` |
| [U02] | Vite nạp plugin React, Tailwind; phục vụ PDFium WASM cùng phiên bản engine trong dev và đóng gói bản phân phối. ReactDOM gắn App vào root. | `frontend/vite.config.ts:8-31`; `frontend/src/main.tsx:1-5` |
| [U03] | Status Google do API trả, xác thực bằng Zod, timeout 15 s; đăng nhập điều hướng trình duyệt đến backend. App bỏ tham số callback, chỉ dùng dấu connected để bỏ cờ logout khi status hợp lệ; logout chỉ là cờ phiên UI. | `frontend/src/lib/google-auth-api.ts:4-24`; `frontend/src/App.tsx:26-38`, `frontend/src/App.tsx:60-76`; `frontend/src/store/useWorkspaceStore.ts:418-428` |
| [U04] | Màn hình chưa kết nối hiển thị trạng thái Gmail/Calendar, có nút thử lại. Khi sẵn sàng hiển thị sidebar và trang danh sách/chi tiết theo store; lỗi danh sách hay provider có thao tác thử lại riêng. | `frontend/src/components/GoogleAuthPage.tsx:40-47`, `frontend/src/components/GoogleAuthPage.tsx:65-91`; `frontend/src/App.tsx:101-139` |
| [U05] | Store Zustand khởi tạo rỗng. Tải danh sách trước, đánh dấu workspaceLoaded ngay khi có danh sách, sau đó tải song song provider, danh tính và hai phần tài nguyên/lịch sử cho từng dự án. Phần lỗi mang trạng thái riêng. | `frontend/src/store/useWorkspaceStore.ts:227-297`, `frontend/src/store/useWorkspaceStore.ts:311-344` |
| [U06] | Tạo dự án với nhãn Gmail mới hoặc có sẵn, tên, biểu tượng, thành viên; tìm theo tên, sắp ngày/tên, mở, đổi tên, xóa có xác nhận. Chỉ mở phiên thuộc đúng dự án. | `frontend/src/store/useWorkspaceStore.ts:354-375`, `frontend/src/store/useWorkspaceStore.ts:454-475`; `frontend/src/components/ProjectListPage.tsx:66-88`, `frontend/src/components/ProjectListPage.tsx:421-428` |
| [U07] | Chi tiết chứa chat, panel tài nguyên hoặc PDF ở cùng vị trí, hộp nháp, cấu hình dự án/luật Inbox/thành viên. Màn hẹp chuyển ngăn, màn rộng có thanh chia chỉnh bằng phím. | `frontend/src/components/ProjectDetailPage.tsx:375-408`, `frontend/src/components/ProjectDetailPage.tsx:429-465`, `frontend/src/components/ProjectDetailPage.tsx:649-652`, `frontend/src/components/ProjectDetailPage.tsx:709-719`, `frontend/src/components/ProjectDetailPage.tsx:777-780` |
| [U08] | Nút đồng bộ/tải PDF và bộ quan sát job. Mở panel gọi resumeOnly, mỗi 5 s lúc tab hiện kiểm tra lại; không phải cứ 5 s là phát lệnh đồng bộ Gmail mới. Khi job chạy vòng đọc trạng thái cách 1,5 s. | `frontend/src/components/ResourcePanel.tsx:100-107`, `frontend/src/components/ResourcePanel.tsx:382-423`; `frontend/src/store/useWorkspaceStore.ts:664-698` |
| [U09] | Ưu tiên thư, lỗi phân tích/thử lại, tóm tắt Markdown, phương án và ràng buộc, trả lời theo phương án, nháp lịch. Trích trang chỉ gắn đích nếu đúng một PDF ứng viên có URL và số trang hợp lệ trong dự án. | `frontend/src/components/ResourceToolbar.tsx:130-162`, `frontend/src/components/ResourceToolbar.tsx:176-180`, `frontend/src/components/ResourceToolbar.tsx:220-234`, `frontend/src/components/ResourceToolbar.tsx:257-286`; `frontend/src/components/CitationMarkdown.tsx:40-79` |
| [U10] | Chuông Inbox trong sidebar; xem trước, tìm/chọn nhãn Gmail rồi xác nhận gắn nhãn và lưu trữ. Không có nhãn đích hợp lệ thì không thể gửi form. | `frontend/src/components/Sidebar.tsx:169`; `frontend/src/components/InboxReviewDialog.tsx:132-178` |
| [U11] | Lượt chat yêu cầu dự án và model đang chọn, lọc ID tài nguyên, tối đa 30. Tin chờ hiển thị trước, SSE cập nhật delta/status/model/summary/done; nhận ID thật rồi tải lại phiên và tài nguyên, không gửi lại nếu chỉ hỏng bước tải lại. | `frontend/src/store/useWorkspaceStore.ts:836-900`; `frontend/src/lib/chat-stream.ts:14-24`, `frontend/src/lib/chat-stream.ts:28-85` |
| [U12] | Thẻ nháp email kiểm người nhận/tiêu đề/nội dung; chỉ sau thao tác gửi và status sent mới báo đã gửi. Nếu sending/uncertain, gọi check thay vì send; tối đa 20 tệp/18 MiB cho thẻ này. | `frontend/src/components/ChatPanel.tsx:545-559`; `frontend/src/components/ChatEmailDraftCard.tsx:37-86`, `frontend/src/components/ChatEmailDraftCard.tsx:89-103`, `frontend/src/components/ChatEmailDraftCard.tsx:165-166` |
| [U13] | Sửa nháp kèm expected_revision, kiểm xung đột, duyệt, kiểm tra lại, hoàn tác; UI chỉ mở Google Calendar khi nháp đã duyệt và có link. | `frontend/src/lib/calendar-api.ts:38-57`, `frontend/src/lib/calendar-api.ts:74-92`; `frontend/src/components/CalendarDraftForm.tsx:137-169`, `frontend/src/components/CalendarDraftForm.tsx:255-279` |
| [U14] | Hook bật khi Google và danh sách dự án sẵn sàng; truy vấn upcoming cho mọi dự án, không gửi ID dự án màn hình. Chạy ngay, mỗi 60 s và khi tab hiện lại; bỏ qua tab ẩn/lượt chồng; dừng timer và bỏ kết quả đến muộn. | `frontend/src/App.tsx:74-76`; `frontend/src/lib/calendar-api.ts:82-85`; `frontend/src/lib/useCalendarReminders.ts:8-22`, `frontend/src/lib/useCalendarReminders.ts:29-41` |
| [U15] | Lọc is_imminent; chống lặp bằng occurrence_id:start_time. Lưu 200 khóa cuối trong sessionStorage, dự phòng Set bộ nhớ. Một toast tối đa ba tên + số còn lại; giờ TP.HCM hoặc cả ngày. Cảnh báo một lần cho mỗi chuỗi lỗi, reset khi đọc thành công. Đây không phải push lịch khi đóng tab. | `frontend/src/lib/useCalendarReminders.ts:6-39`; `frontend/src/store/useWorkspaceStore.ts:934-944` |
| [U16] | Hộp chọn provider/model có kiểm tra bằng đọc danh sách, không chứng minh inference thành công, không khởi động model. Store ghi feedback cùng câu hỏi và phản hồi khi collectRlFeedback bật. | `frontend/src/components/ModelSettingsDialog.tsx:330-355`, `frontend/src/components/ModelSettingsDialog.tsx:536`, `frontend/src/components/ChatPanel.tsx:578-585`, `frontend/src/components/ChatPanel.tsx:833-836`; `frontend/src/store/useWorkspaceStore.ts:920-931` |
| [U17] | API chung dùng base URL có thể cấu hình, mặc định localhost:8000, gắn project_id khi cần; phân biệt lỗi HTTP và kết quả 204. SSE kiểm MIME, parse sự kiện bằng schema, ngắt khi 45 s không có dữ liệu, không tự phát lại. | `frontend/src/lib/api-client.ts:3-24`; `frontend/src/lib/chat-stream.ts:30-59`, `frontend/src/lib/chat-stream.ts:64-85` |
| [U18] | Điều hướng hẹp có Escape, trả focus, aria-expanded, inert; chủ đề sáng/tối/hệ thống phản ứng với OS, tùy chọn theme trong localStorage. Đây là cơ chế cụ thể, không phải chứng nhận WCAG. | `frontend/src/App.tsx:42-56`, `frontend/src/App.tsx:78-99`, `frontend/src/App.tsx:112-125`; `frontend/src/store/useWorkspaceStore.ts:199-205`, `frontend/src/store/useWorkspaceStore.ts:407-415` |
| [U19] | Huấn luyện là CLI ngoài ứng dụng: đọc hai JSONL lịch/phương án; nhánh huấn luyện lập Dataset chỉ có prompt, cấu hình LoRA và GRPO, gọi train/save_model. Nhánh test_rewards dùng một completion soạn sẵn, không đánh giá trên tập giữ lại. | `training/scripts/train_rl_grpo.py:49-79`, `training/scripts/train_rl_grpo.py:91-122`, `training/scripts/train_rl_grpo.py:131-162`; `training/scripts/reward_functions.py:38-79`, `training/scripts/reward_functions.py:93-116` |
| [U20] | Mismatch: YAML kê bảy target_modules, script chọn bốn projection; CLI không truyền YAML. Reward lịch có nhánh so nhãn nhưng Dataset truyền trainer chỉ giữ prompt. Export ghi Modelfile trỏ đến GGUF có sẵn và in hướng dẫn, không tự chuyển checkpoint hay chạy ollama create. | `training/configs/grpo_config.yaml:10-21`; `training/scripts/train_rl_grpo.py:91-106`, `training/scripts/train_rl_grpo.py:131-162`; `training/scripts/reward_functions.py:58-75`; `training/scripts/export_to_ollama.py:10-35` |
| [U21] | Mismatch tài liệu–UI: hướng dẫn mô tả năm tab ngang và tự đồng bộ sự kiện; App hiện chọn danh sách/chi tiết, chức năng nằm trong panel/hộp thoại; lịch có bước rà soát và duyệt. Không dùng mô tả cũ làm sơ đồ màn hình. | `docs/USER_GUIDE.md:37-43`, `docs/USER_GUIDE.md:113-122`; `frontend/src/App.tsx:135-137`; `frontend/src/components/ProjectDetailPage.tsx:375-385`, `frontend/src/components/ProjectDetailPage.tsx:436-465`; `frontend/src/components/CalendarDraftForm.tsx:255-279` |

**Giới hạn diễn giải:** Đăng xuất giao diện không đồng nghĩa thu hồi token Google [U03]; workspaceLoaded không đảm bảo mọi phần đã tải [U05]. Thành viên trong danh bạ không phải người dùng dùng chung máy chủ [U01]. Đồng bộ và nhắc lịch dùng nhịp, phạm vi khác nhau [U08], [U14]. Thu feedback không phải vòng tự học trực tuyến; không có số liệu accuracy, tốc độ phục vụ hoặc chất lượng adapter rút ra từ các đoạn mã [U16], [U19], [U20].

---

## DeskHive — sổ đối chiếu backend

Ảnh chụp mã nguồn checkout chính, không gồm worktree phụ. Đường dẫn tính từ gốc kho. Kiểm kê tĩnh: đếm từng decorator HTTP của các router được đăng ký và của ứng dụng; một bí danh là một cặp method/path riêng. Không chạy server, gọi Google, đo tải hoặc chạy migration trên dữ liệu người dùng.

### Giao diện HTTP (đối chiếu từng tuyến ở cuối sổ)

- [API01] 11 router được nhập và gắn không thêm tiền tố; chúng khai báo 95 cặp HTTP. Ba GET trực tiếp đưa tổng số lên 98. `/static` là mount có điều kiện, không phải decorator; ứng dụng dùng tài liệu FastAPI mặc định. `/` cũng nhận callback loopback. `backend/app/main.py:10-20`, `backend/app/main.py:42-47`, `backend/app/main.py:58-69`, `backend/app/main.py:101-129`.
- [API02] OAuth (3): status không cache; khởi tạo ở đúng origin, cookie state; callback đối chiếu state rồi chuyển hướng, không giao token cho frontend. `backend/app/api/auth.py:15-71`, `backend/app/services/google_oauth.py:92-131`, `backend/app/services/google_oauth.py:155-180`.
- [API03] Dự án (7): cấu hình và thành viên, danh sách/tài nguyên gồm tổng quan ngày, PDF, thư, nháp; xóa vật lý, restore trả 410. `backend/app/api/projects.py:19-130`, `backend/app/services/daily_overview.py:35-59`, `backend/app/services/project_deletion.py:39-98`.
- [API04] Email (29): gửi Gmail trực tiếp khác luồng duyệt trả lời; fetch thô khác sync nhãn; `/sync`, `/analyze`, `/poll-now` dùng chung bộ nhận việc; rules cũ trả 410. Báo cáo ngày có thể xuất/tải PDF. `backend/app/api/emails.py:78-139`, `backend/app/api/emails.py:140-238`, `backend/app/api/emails.py:252-366`, `backend/app/api/emails.py:370-453`, `backend/app/services/pdf_generator.py:16-33`.
- [API05] Inbox (8): cài đặt, nhãn, thông báo phân trang theo ID, đánh dấu đã xem **trong DB**, liên kết Gmail, xem trước và chọn đích. Phân loại cục bộ không lấy model dự phòng; khi nhiều dự án khớp phải xem lại. `backend/app/api/inbox.py:131-220`, `backend/app/services/inbox_routing.py:299-380`, `backend/app/services/inbox_classifier.py:73-89`.
- [API06] Tài liệu (4): kiểm tra đầu tệp và giới hạn trước khi tóm tắt PDF, lưu tệp gốc và văn bản theo trang/đoạn; lỗi ghi DB dọn bản sao, lỗi trích nháp lịch sau commit chỉ ghi cảnh báo. Phân biệt với tóm tắt văn bản không có tệp gốc. `backend/app/api/documents.py:49-112`, `backend/app/api/documents.py:129-207`, `backend/app/services/document_processing.py:22-44`.
- [API07] Chat (11): phiên/tin, nháp gửi và đối soát; đồng bộ hoặc SSE có sự kiện kết thúc/lỗi, worker riêng; upload trong chat đã bỏ. `backend/app/api/chat.py:102-126`, `backend/app/api/chat.py:142-249`, `backend/app/api/chat.py:250-305`, `backend/app/api/chat.py:393-417`, `backend/app/services/chat_runtime.py:184-210`, `backend/app/services/chat_runtime.py:284-336`.
- [API08] Phương án (3): đề xuất theo vấn đề ghi `solutions`, nhưng tinh chỉnh tài nguyên ghi JSON và phiên bản trên thư hoặc tài liệu, không thêm dòng vào `solutions`. `backend/app/api/solutions.py:17-74`, `backend/app/services/solution_workflow.py:22-48`, `backend/app/services/solution_workflow.py:78-100`.
- [API09] Lịch (15): hai đường trích xuất chỉ tạo nháp; tạo thẳng trả 410. Duyệt, kiểm tra trùng/xung đột, đọc lại Google rồi mới xác nhận, hỗ trợ đối soát, hoàn tác, tải ICS và truy vấn liên dự án theo cờ. `backend/app/api/calendar.py:31-133`, `backend/app/services/calendar_workflow.py:292-369`, `backend/app/services/calendar_workflow.py:374-433`.
- [API10] Tác vụ (4): danh sách, tạo, sửa và xóa theo dự án; không có GET chi tiết riêng. `backend/app/api/tasks.py:47-97`, `backend/app/api/tasks.py:130-164`.
- [API11] Phản hồi (5): cờ dự án chặn ghi khi tắt; danh sách/thống kê theo dự án. Hai route quản trị không yêu cầu project_scope: xuất dataset thật nhưng loss/log mô phỏng; reload chỉ hỏi trạng thái và ước lượng VRAM. `backend/app/api/feedback.py:47-96`, `backend/app/api/feedback.py:150-176`, `backend/app/api/feedback.py:185-248`.
- [API12] LLM (6): lưu cấu hình và bí mật riêng, chống trùng ID model giữa các provider ở tầng ứng dụng, dọn selection khi xóa; fallback phải cục bộ, discovery là hành động riêng. `backend/app/api/llm.py:13-84`, `backend/app/services/llm_settings.py:19-46`, `backend/app/services/llm_settings.py:54-83`.

### Vòng đời, lưu trữ, di trú

- [API13] Lifespan gọi init_db trước khi bật poller theo cờ; sau yield yêu cầu dừng, không chờ hoàn thành job. Có ba lịch nền độc lập (đồng bộ dự án, phát hiện Inbox, phân loại AI). `backend/app/main.py:27-46`, `backend/app/services/email_poller.py:21-57`.
- [API14] SQLAlchemy lấy URL cấu hình (SQLite tệp mặc định), giải đường dẫn và bật foreign_keys trên từng kết nối SQLite; get_db đóng session ở finally, việc commit thuộc nghiệp vụ. `backend/app/config.py:89`, `backend/app/database/database.py:7-32`. Không có cam kết hỗ trợ mọi DB chỉ vì URL cấu hình được.
- [API15] Di trú ngay trong init_db, không thấy chuỗi phiên bản Alembic trong backend: create_all, dò cột rồi ALTER, tạo chỉ mục, bổ sung dữ liệu Inbox, tài liệu, email và lịch; khi khởi động đánh dấu thư processing bị gián đoạn thành error. `backend/app/database/database.py:35-105`.
- [API16] Gom hàng mồ côi của bảy bảng vào dự án legacy, điền ID nhà cung cấp và vai trò người gửi, chỉ mục ghép thư; trigger SQLite chặn INSERT vào dự án không còn hoạt động, bảo vệ tin chat trên DB cũ; nhập nháp cũ nếu chưa có và bỏ qua JSON hỏng. Có mã kiểm thử lặp migration, không coi là kết quả chạy. `backend/app/database/database.py:106-147`, `backend/app/services/calendar_workflow.py:99-116`, `backend/tests/test_projects.py:157`, `backend/tests/test_inbox_project_integration.py:57`.
- [API17] Phạm vi dự án là bộ lọc, không phải tài khoản/RBAC. Thiếu project_id chọn/tạo legacy; owned_query cho legacy có thể đọc cả hàng NULL. CORS rộng, auth Google riêng, và calendar có truy vấn tổng hợp. `backend/app/services/projects.py:9-32`, `backend/app/main.py:49-69`, `backend/app/api/calendar.py:98-119`.
- [API18] Một worker daemon/hàng đợi và tiến độ trong RAM, giữ một việc đang chờ/chạy mỗi dự án; xóa tín hiệu Inbox theo timestamp đã đọc và chỉ khi lưu thành công. Dữ liệu nguồn và kết quả phân tích ghi riêng; retry từ nội dung đã lưu. `backend/app/services/email_sync_jobs.py:15-86`, `backend/app/services/email_ingest.py:117-221`, `backend/app/services/email_analysis.py:101-134`.
- [API19] Duyệt thư: soạn khác với phát lệnh; gửi dùng mã yêu cầu/hàm băm và RFC Message-ID; ghi nhận kết quả mơ hồ rồi đối soát, không mặc định tái gửi. Xóa dự án khóa tạm, gỡ liên kết hai chiều lịch, dọn hàng và tệp, không phải API thu hồi thư đã gửi. `backend/app/services/email_reply.py:185-240`, `backend/app/services/email_reply.py:293-366`, `backend/app/services/project_deletion.py:39-98`.
- [API20] Kiểm soát phiên bản: nháp lịch từ 1, PATCH kiểm tra rồi tăng theo điều kiện; duyệt cũng khóa phiên bản trước khi ghi lịch pending. Phương án tài nguyên từ 0, kiểm tra trước suy luận và UPDATE theo phiên bản sau suy luận; tối đa 20 ràng buộc, kết quả 1–3 phương án, xung đột 409. `backend/app/schemas/calendar.py:118-131`, `backend/app/database/models.py:116-117`, `backend/app/database/models.py:139-140`, `backend/app/database/models.py:213-217`, `backend/app/schemas/solution.py:10-25`, `backend/app/services/solution_workflow.py:29-39`, `backend/app/services/solution_workflow.py:78-98`, `backend/app/services/calendar_workflow.py:119-129`, `backend/app/services/calendar_workflow.py:310-342`.
- [API21] Kiểm tra đầu vào không phải ràng buộc SQL: project config 30–720 phút, 30 luật Inbox, tên và ID nhãn đi đôi; tệp PDF mặc định 50 MiB; gửi trả lời tối đa 20 đính kèm, ngân sách byte riêng. Schema thư nội bộ khác hợp đồng HTTP, pagination và chat có kiểu riêng. `backend/app/schemas/project.py:75-103`, `backend/app/api/documents.py:54-65`, `backend/app/config.py:73`, `backend/app/api/emails.py:107-123`, `backend/app/schemas/email_reply.py:8-44`, `backend/app/schemas/email.py:6-24`, `backend/app/schemas/pagination.py:7-12`, `backend/app/schemas/chat.py:32-79`, `backend/app/schemas/llm.py:22-55`.
- [API22] Middleware che query callback; riêng lỗi validation `/api/llm/` không lặp giá trị gửi vào; ngoại lệ LLMError ánh xạ mã HTTP. Trích dẫn hiển thị trong chat khác dấu nguồn bị lược trong văn bản báo cáo. `backend/app/main.py:72-98`, `backend/app/services/chat_runtime.py:284-336`, `backend/app/services/report_citations.py:15-22`.

### 18 bảng ORM: nguồn khai báo khóa và vai trò

- [API23] Ba bảng cấu hình: `llm_providers` (PK id, catalog JSON); `llm_provider_secrets` (PK/FK provider_id, CASCADE); `llm_runtime` (PK id, hai model ID không FK, service dùng dòng 1). `backend/app/database/models.py:8-27`, `backend/app/services/llm_settings.py:38-55`.
- [API24] `projects`: PK id, ba khóa duy nhất đơn **độc lập** trên mail_label_id/name/key, nullable. `project_members`: PK id, FK project_id bắt buộc, UNIQUE(project_id,email). `backend/app/database/models.py:30-45`, `backend/app/database/models.py:86-93`.
- [API25] `inbox_mailboxes`: PK account_key, lưu checkpoint; `inbox_notifications`: PK id tự tăng, FK hộp thư, UNIQUE(account_key,message_id), ba chỉ mục phân trang/trạng thái/chưa xem; project_id chỉ là dấu vết logic, không FK. `backend/app/database/models.py:48-83`.
- [API26] `documents`, `emails_processed`: FK project_id nullable, PK id; nguồn và phương án lưu trên mỗi hàng. Email có unique index(project_id,source,provider_message_id); ID nghiệp vụ cũ được giữ. `backend/app/database/models.py:96-119`, `backend/app/database/models.py:184-224`.
- [API27] `calendar_drafts`, `calendar_events`: PK id, FK dự án và FK chéo ở approved_event_id/draft_id (đều nullable, không UNIQUE); draft có FK phiên chat tùy chọn. resource_id không FK. Chỉ mục UNIQUE trên stable_hash của sự kiện. `backend/app/database/models.py:131-170`.
- [API28] `solutions`, `tasks`, `rl_feedbacks`: PK id, mỗi bảng có FK dự án nullable. source_reference của task là chuỗi không FK. `backend/app/database/models.py:173-181`, `backend/app/database/models.py:276-302`.
- [API29] `sent_mails`: PK id, FK dự án bắt buộc, RFC Message-ID duy nhất, request_hash **không** UNIQUE; resource_id và solution_id không FK. `email_folder_rules`: PK id, folder_name duy nhất, không FK dự án; các route rules cũ trả 410. `backend/app/database/models.py:227-255`, `backend/app/api/emails.py:357-366`.
- [API30] `chat_sessions` (PK id, FK dự án nullable), `chat_messages` (PK id, FK phiên bắt buộc, ON DELETE CASCADE); metadata/lịch sử công cụ lưu JSON. `backend/app/database/models.py:305-325`.

### Đối chiếu báo cáo gốc

- [API31] Mục 2 gom hộp thư ở mức nghiệp vụ; trong mã có hai router emails/inbox, cùng ba GET riêng của main. Bổ sung phạm vi thay vì coi báo cáo đếm sai. `docs/report/report/pages/body.tex:9-19`, `backend/app/main.py:58-69`, `backend/app/main.py:101-129`.
- [API32] Câu “các biến môi trường … chỉ khởi tạo cấu hình cho cơ sở dữ liệu mới” chưa chính xác về điều kiện: runtime() kiểm tra **dòng id=1**, không kiểm tra tuổi tệp DB. Quy trình soạn/duyệt đúng cho nháp chat và trả lời phương án, nhưng không phải tiền điều kiện của mọi API gửi: `/api/emails/send` nhận trực tiếp người nhận/tiêu đề/nội dung. `docs/report/report/pages/body.tex:39-43`, `docs/report/report/pages/body.tex:51-55`, `backend/app/services/llm_settings.py:42-63`, `backend/app/api/emails.py:78-99`.

### Sổ tuyến chi tiết

Mã nhóm nối từng hàng với nhận xét và nguồn triển khai ở trên; `path:line` của từng decorator được giữ nguyên để phát hiện thiếu bí danh hoặc nhầm phương thức.

| Mã | HTTP | Đường dẫn | Nguồn | Chức năng thực hiện |
|---|---|---|---|---|
| [API01] | GET | `/api/account` | `backend/app/main.py:101` | Đọc hồ sơ chủ máy từ cấu hình hoặc tài khoản Google. |
| [API01] | GET | `/` | `backend/app/main.py:114` | Trả dashboard cũ hoặc tiếp nhận callback OAuth loopback. |
| [API01] | GET | `/health` | `backend/app/main.py:127` | Báo tiến trình HTTP đang phản hồi; không thăm dò Google hay DB. |
| [API02] | GET | `/api/auth/google/status` | `backend/app/api/auth.py:30` | Kiểm tra trạng thái kết nối Google. |
| [API02] | GET | `/api/auth/google/start` | `backend/app/api/auth.py:36` | Khởi tạo OAuth và chuyển hướng trình duyệt. |
| [API02] | GET | `/api/auth/google/callback` | `backend/app/api/auth.py:60` | Kiểm tra state/cookie, đổi mã và trở về giao diện. |
| [API03] | GET | `/api/projects` | `backend/app/api/projects.py:64` | Tìm và sắp xếp các dự án hiện hành. |
| [API03] | POST | `/api/projects` | `backend/app/api/projects.py:72` | Tạo dự án cùng cấu hình và thành viên. |
| [API03] | GET | `/api/projects/{project_id}` | `backend/app/api/projects.py:79` | Đọc chi tiết dự án. |
| [API03] | PATCH | `/api/projects/{project_id}` | `backend/app/api/projects.py:84` | Sửa thông tin, thành viên hoặc cấu hình. |
| [API03] | DELETE | `/api/projects/{project_id}` | `backend/app/api/projects.py:89` | Xóa vĩnh viễn dữ liệu cục bộ của dự án. |
| [API03] | POST | `/api/projects/{project_id}/restore` | `backend/app/api/projects.py:95` | Trả 410: không khôi phục dự án đã xóa. |
| [API03] | GET | `/api/projects/{project_id}/resources` | `backend/app/api/projects.py:100` | Tập hợp PDF, thư, nháp và tổng quan ngày. |
| [API04] | POST | `/api/emails/send` | `backend/app/api/emails.py:78` | Gửi trực tiếp nội dung đã cung cấp qua Gmail. |
| [API04] | POST | `/api/emails/reply-draft` | `backend/app/api/emails.py:102` | Soạn nháp trả lời theo phương án đã chọn. |
| [API04] | POST | `/api/emails/reply-send` | `backend/app/api/emails.py:107` | Gửi thư trả lời đã duyệt cùng tệp đính kèm. |
| [API04] | GET | `/api/emails/reply-sends` | `backend/app/api/emails.py:126` | Liệt kê các lượt gửi; có thể lọc theo tài nguyên. |
| [API04] | POST | `/api/emails/reply-sends/{send_id}/reconcile` | `backend/app/api/emails.py:135` | Đối chiếu lượt gửi có kết quả chưa rõ. |
| [API04] | GET | `/api/emails/gmail/status` | `backend/app/api/emails.py:140` | Đọc trạng thái cấu hình và xác thực Gmail. |
| [API04] | POST | `/api/emails/gmail/fetch` | `backend/app/api/emails.py:161` | Đọc thư theo nhãn qua Gmail, không gọi mô hình. |
| [API04] | GET | `/api/emails/folders` | `backend/app/api/emails.py:188` | Liệt kê tên nhãn Gmail của người dùng. |
| [API04] | GET | `/api/emails/labels` | `backend/app/api/emails.py:189` | Bí danh cùng trình xử lý liệt kê nhãn. |
| [API04] | POST | `/api/emails/fetch` | `backend/app/api/emails.py:199` | Lấy thư thô theo nhãn, bộ lọc và token trang. |
| [API04] | POST | `/api/emails/sync` | `backend/app/api/emails.py:252` | Nhận việc đồng bộ dự án (202). |
| [API04] | POST | `/api/emails/sync-jobs` | `backend/app/api/emails.py:257` | Xếp việc đồng bộ theo nhãn dự án (202). |
| [API04] | GET | `/api/emails/sync-jobs/current` | `backend/app/api/emails.py:266` | Đọc tiến độ hoặc kết quả của việc hiện tại. |
| [API04] | POST | `/api/emails/analyze` | `backend/app/api/emails.py:271` | Tương thích: xếp việc đồng bộ dự án, không dùng bộ lọc tự do (202). |
| [API04] | POST | `/api/emails/poll-now` | `backend/app/api/emails.py:277` | Kích hoạt đồng bộ dự án qua cùng hàng đợi (202). |
| [API04] | POST | `/api/emails/route` | `backend/app/api/emails.py:286` | Chuyển thư đã chỉ định về nhãn dự án. |
| [API04] | POST | `/api/emails/processed/{email_id}/retry` | `backend/app/api/emails.py:296` | Thử phân tích lại thư đã lưu. |
| [API04] | PATCH | `/api/emails/processed/{email_id}/urgency` | `backend/app/api/emails.py:304` | Thay đổi mức khẩn cấp sau khi phân tích. |
| [API04] | GET | `/api/emails/processed/{email_id}/pdf/{attachment_index}` | `backend/app/api/emails.py:316` | Mở PDF đính kèm theo chỉ số. |
| [API04] | GET | `/api/emails/processed/{email_id}/pdf` | `backend/app/api/emails.py:329` | Mở PDF đính kèm đầu tiên. |
| [API04] | GET | `/api/emails/processed` | `backend/app/api/emails.py:334` | Lọc, liệt kê hoặc phân trang thư đã nhập. |
| [API04] | GET | `/api/emails/rules` | `backend/app/api/emails.py:358` | Trả 410: không còn đọc luật thư mục cũ. |
| [API04] | POST | `/api/emails/rules` | `backend/app/api/emails.py:359` | Trả 410: không còn tạo luật thư mục cũ. |
| [API04] | DELETE | `/api/emails/rules/{rule_id}` | `backend/app/api/emails.py:364` | Trả 410: không còn xóa luật thư mục cũ. |
| [API04] | POST | `/api/emails/daily-digest` | `backend/app/api/emails.py:370` | Tổng hợp thư trong ngày của dự án. |
| [API04] | POST | `/api/emails/daily-digest/export-pdf` | `backend/app/api/emails.py:379` | Xuất bản tổng hợp ngày thành PDF. |
| [API04] | GET | `/api/emails/daily-digest/download/{filename}` | `backend/app/api/emails.py:401` | Tải bản PDF tổng hợp thuộc dự án. |
| [API04] | GET | `/api/emails/mailbox-labels` | `backend/app/api/emails.py:434` | Liệt kê ID và tên nhãn hộp thư Gmail. |
| [API04] | POST | `/api/emails/mailbox-labels` | `backend/app/api/emails.py:444` | Lấy hoặc tạo nhãn theo tên; trả ID nhãn. |
| [API05] | GET | `/api/emails/inbox/settings` | `backend/app/api/inbox.py:131` | Đọc cấu hình theo dõi của hộp thư hiện tại. |
| [API05] | PUT | `/api/emails/inbox/settings` | `backend/app/api/inbox.py:136` | Bật hoặc tắt theo dõi và phân loại AI. |
| [API05] | GET | `/api/emails/inbox/labels` | `backend/app/api/inbox.py:141` | Liệt kê nhãn người dùng có thể chọn. |
| [API05] | GET | `/api/emails/inbox/notifications` | `backend/app/api/inbox.py:149` | Lấy trang thông báo và số chưa xem. |
| [API05] | POST | `/api/emails/inbox/notifications/read` | `backend/app/api/inbox.py:178` | Ghi nhận đã xem thông báo cục bộ, không sửa trạng thái đọc trên Gmail. |
| [API05] | GET | `/api/emails/inbox/notifications/{notification_id}/gmail-link` | `backend/app/api/inbox.py:190` | Chuyển hướng 303 sang Gmail. |
| [API05] | GET | `/api/emails/inbox/notifications/{notification_id}/preview` | `backend/app/api/inbox.py:200` | Xem trước thư của thông báo. |
| [API05] | POST | `/api/emails/inbox/notifications/{notification_id}/route` | `backend/app/api/inbox.py:212` | Chuyển thư đến nhãn hoặc dự án được chọn. |
| [API06] | POST | `/api/documents/summarize-pdf` | `backend/app/api/documents.py:49` | Tải PDF, tóm tắt và lưu nguồn theo trang. |
| [API06] | POST | `/api/documents/summarize-text` | `backend/app/api/documents.py:129` | Tóm tắt văn bản và lưu tài nguyên. |
| [API06] | GET | `/api/documents` | `backend/app/api/documents.py:173` | Liệt kê tài liệu của dự án. |
| [API06] | GET | `/api/documents/{document_id}/file` | `backend/app/api/documents.py:199` | Mở tệp PDF gốc của tài liệu. |
| [API07] | POST | `/api/chat/email-drafts/{message_id}/send` | `backend/app/api/chat.py:102` | Gửi nháp thư của tin chat sau khi duyệt. |
| [API07] | POST | `/api/chat/email-drafts/{message_id}/check` | `backend/app/api/chat.py:122` | Đối soát nháp thư chat với trạng thái gửi. |
| [API07] | GET | `/api/chat/sessions` | `backend/app/api/chat.py:142` | Liệt kê phiên và số tin nhắn. |
| [API07] | POST | `/api/chat/sessions` | `backend/app/api/chat.py:164` | Tạo phiên mới. |
| [API07] | GET | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:182` | Đọc phiên và lịch sử tin nhắn. |
| [API07] | PATCH | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:203` | Sửa tiêu đề phiên. |
| [API07] | DELETE | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:226` | Xóa phiên và tin nhắn. |
| [API07] | POST | `/api/chat` | `backend/app/api/chat.py:243` | Hỏi đáp trên nguồn đã chọn, trả kết quả một lần. |
| [API07] | POST | `/api/chat/stream` | `backend/app/api/chat.py:249` | Trả sự kiện SSE của cùng luồng hỏi đáp. |
| [API07] | POST | `/api/chat/with-file` | `backend/app/api/chat.py:393` | Trả 410: tải tệp qua tài nguyên, không qua chat. |
| [API07] | GET | `/api/chat/status` | `backend/app/api/chat.py:403` | Đọc chẩn đoán Ollama và cấu hình dịch vụ. |
| [API08] | POST | `/api/solutions/resources/{resource_id}/refine` | `backend/app/api/solutions.py:17` | Tinh chỉnh phương án từ nguồn và phiên bản hiện tại. |
| [API08] | POST | `/api/solutions/propose` | `backend/app/api/solutions.py:31` | Đề xuất theo mô tả vấn đề và lưu bản phân tích. |
| [API08] | GET | `/api/solutions` | `backend/app/api/solutions.py:67` | Liệt kê các đề xuất độc lập trong dự án. |
| [API09] | POST | `/api/calendar/drafts` | `backend/app/api/calendar.py:31` | Lưu nháp lịch. |
| [API09] | GET | `/api/calendar/drafts` | `backend/app/api/calendar.py:38` | Liệt kê nháp; có thể lọc theo tài nguyên. |
| [API09] | GET | `/api/calendar/drafts/{draft_id}` | `backend/app/api/calendar.py:47` | Đọc chi tiết nháp. |
| [API09] | PATCH | `/api/calendar/drafts/{draft_id}` | `backend/app/api/calendar.py:52` | Cập nhật nháp với phiên bản kỳ vọng. |
| [API09] | POST | `/api/calendar/drafts/extract` | `backend/app/api/calendar.py:57` | Trích nháp từ nguồn hoặc văn bản, chưa tạo sự kiện. |
| [API09] | POST | `/api/calendar/extract-and-schedule` | `backend/app/api/calendar.py:58` | Bí danh tương thích: chỉ trích nháp. |
| [API09] | POST | `/api/calendar/conflicts` | `backend/app/api/calendar.py:64` | Kiểm tra xung đột khung giờ. |
| [API09] | POST | `/api/calendar/events` | `backend/app/api/calendar.py:77` | Duyệt nháp và xác nhận sự kiện qua Google. |
| [API09] | POST | `/api/calendar/create` | `backend/app/api/calendar.py:82` | Trả 410: không tạo thẳng sự kiện bằng AI. |
| [API09] | POST | `/api/calendar/events/{event_id}/verify` | `backend/app/api/calendar.py:87` | Đọc lại Google để đối soát sự kiện. |
| [API09] | DELETE | `/api/calendar/events/{event_id}` | `backend/app/api/calendar.py:92` | Hoàn tác sự kiện qua dịch vụ lịch. |
| [API09] | GET | `/api/calendar/events` | `backend/app/api/calendar.py:98` | Liệt kê sự kiện chưa xóa, có thể tổng hợp nhiều dự án. |
| [API09] | GET | `/api/calendar/upcoming` | `backend/app/api/calendar.py:115` | Lấy lịch sắp tới trong cửa sổ thời gian. |
| [API09] | GET | `/api/calendar/google/status` | `backend/app/api/calendar.py:122` | Kiểm tra trạng thái kết nối Google Calendar. |
| [API09] | GET | `/api/calendar/download-ics/{event_id}` | `backend/app/api/calendar.py:127` | Tải ICS cho lịch đã xác nhận hoặc lịch cũ. |
| [API10] | GET | `/api/tasks` | `backend/app/api/tasks.py:47` | Lọc và liệt kê tác vụ của dự án. |
| [API10] | POST | `/api/tasks` | `backend/app/api/tasks.py:96` | Tạo tác vụ. |
| [API10] | PATCH | `/api/tasks/{task_id}` | `backend/app/api/tasks.py:130` | Sửa thuộc tính tác vụ. |
| [API10] | DELETE | `/api/tasks/{task_id}` | `backend/app/api/tasks.py:157` | Xóa tác vụ. |
| [API11] | POST | `/api/feedback` | `backend/app/api/feedback.py:47` | Lưu phản hồi nếu dự án cho phép thu thập. |
| [API11] | GET | `/api/feedback` | `backend/app/api/feedback.py:80` | Lọc và liệt kê phản hồi. |
| [API11] | GET | `/api/feedback/stats` | `backend/app/api/feedback.py:150` | Tổng hợp thống kê phản hồi theo dự án. |
| [API11] | POST | `/api/feedback/train-dpo` | `backend/app/api/feedback.py:185` | Xuất tập DPO; nhật ký và loss là mô phỏng. |
| [API11] | POST | `/api/feedback/reload-model` | `backend/app/api/feedback.py:224` | Kiểm tra Ollama và ước lượng VRAM, không nạp lại trọng số. |
| [API12] | GET | `/api/llm/settings` | `backend/app/api/llm.py:13` | Đọc cấu hình, model hiện tại và trạng thái có khóa. |
| [API12] | PUT | `/api/llm/providers/{provider_id}` | `backend/app/api/llm.py:18` | Lưu nhà cung cấp, danh mục model và khóa nếu có. |
| [API12] | DELETE | `/api/llm/providers/{provider_id}` | `backend/app/api/llm.py:44` | Xóa nhà cung cấp, bỏ lựa chọn liên quan. |
| [API12] | PUT | `/api/llm/selection` | `backend/app/api/llm.py:60` | Chọn model chính hỗ trợ văn bản. |
| [API12] | PUT | `/api/llm/fallback` | `backend/app/api/llm.py:69` | Chọn hoặc bỏ model dự phòng cục bộ. |
| [API12] | POST | `/api/llm/providers/discover` | `backend/app/api/llm.py:81` | Chủ động yêu cầu đầu cuối liệt kê model. |

---

## Chứng cứ mục 3 — từ Inbox/PDF đến kết quả lưu trữ

Mốc mã nguồn: `main`, `861b59a71ffc00b30855e38851990705b917c17d`. Đường dẫn tính từ gốc repo; dòng bắt đầu từ 1. Đọc mã và thân ca thử, không chạy suy luận, kiểm thử hay build. `body.tex` là bản báo cáo ở workspace, không phải bằng chứng về hành vi máy chủ.

### PDF, bản tóm tắt, phương án

- [I01] Upload `/api/documents/summarize-pdf` kiểm đuôi, đọc tối đa giới hạn + 1 byte, đòi `%PDF-` ở đầu; loader chung chỉ tìm chữ ký trong 1.024 byte đầu, từ chối rỗng, quá cỡ, lỗi mở, 0 trang hoặc quá số trang. `backend/app/api/documents.py:49-71`; `backend/app/rag/pdf_loader.py:35-40,76-118`.
- [I02] PyMuPDF lấy text từng trang, bỏ dòng trắng, giữ trang vật lý đánh số từ 1; chỉ trang có chữ mới có marker trong full_text. `is_scan` dùng trung bình trước OCR <30 ký tự/trang, còn danh sách thử OCR dùng từng trang <30. Khi bật, raster 150 dpi, Tesseract vie+eng; lỗi OCR trả chuỗi rỗng. Chỉ thay trang khi OCR có kết quả; giữ cảnh báo, danh sách trang OCR. `backend/app/rag/pdf_loader.py:43-59,124-193`.
- [I03] Trang lưu `{page_number,text}`; chunk lưu chỉ số từ 0, trang đầu (fallback 1), toàn bộ `page_numbers`, text. Ước lượng ceil(1,3 × số từ), chia cửa sổ theo từ, giữ đầu trang/tên tệp, thu ngắn tới khi cả nhãn và text vừa ngân sách, trượt có overlap nhưng phải tiến; không phải tokenizer của model. `backend/app/services/document_processing.py:22-31`; `backend/app/rag/chunker.py:17-41,44-96`.
- [I04] Mặc định 50 MiB, 1.000 trang, OCR tắt; ngưỡng direct/map 3.500, chunk 2.500, overlap 200; chunk và ngưỡng ≥128, chunk ≤ ngưỡng, 0 ≤ overlap < chunk. `backend/app/config.py:72-86`. Đây là cấu hình, không phải số đo thực nghiệm.
- [I05] Upload gọi `process_pdf_context`, lỗi khi không có text, chuyển full_text sang summary; sau thành công giữ PDF, pages/chunks, summary/Markdown và deadlines, xóa file nếu commit thất bại; lỗi trích nháp lịch sau đó chỉ thêm cảnh báo. Kết quả POST có key_points/commitments; GET danh sách không trả hai mảng đó. `backend/app/services/document_processing.py:34-44`; `backend/app/api/documents.py:72-126,173-196`.
- [I06] Summary PDF yêu cầu Markdown bốn phần + nguồn; ≤ ngưỡng gửi toàn văn, trên ngưỡng chia lại full_text với cùng cấu hình, map tuần tự tối đa 12 ý theo prompt, gộp lặp nếu ghi chú còn dài, dừng lỗi nếu không ngắn hơn; cuối cùng parse bốn tiêu đề Việt/Anh bằng regex, lấy từng dòng làm phần tử. Không phải JSON model trả. `backend/app/agents/summary_agent.py:32-99,102-103,132-165,167-237`. Đường agent `summarize_pdf` riêng trả summary cảnh báo cho scan rỗng, không đồng nhất với upload [I05]: `backend/app/agents/summary_agent.py:239-270`.
- [I07] PDF trong thư đi qua extractor chung nhưng không gọi summary PDF độc lập: lưu file, giữ metadata/pages/chunks, không đọc lại PDF đã có text và không lỗi; thiếu file/trang chữ hoặc thiếu số PDF làm phân tích thư thất bại; retry error có claim. Context ghép tiêu đề, người gửi, thời gian, body, warning và trang có tên tệp; hàng cũ có thể chỉ còn pdf_summary. `backend/app/services/email_ingest.py:63-106,117-160,163-197,200-218`.
- [I08] Phân tích email trả JSON `EmailContextAnalysis` có bốn trường tóm tắt, urgency, cờ issue/calendar, options và draft; prompt yêu cầu 1–3 khi có vấn đề, schema cho tối đa 5, bỏ options nếu cờ issue false. Có một lượt sửa khi validation Pydantic lỗi. Ngữ cảnh dài: giữ header, chia theo phần còn lại của cửa sổ, notes tối đa 12 facts, gộp có kiểm tra co lại; dưới 256 token cho schema hoặc dưới 128 sau header thì dừng. `backend/app/services/email_analysis.py:26-57,60-97,101-131,134-173`; `backend/app/services/email_ingest.py:78-106`.
- [I09] `/api/solutions/resources/{resource_id}/refine` giới hạn project, 404 nếu không có; email phải processed; revision cũ 409 trước inference. Constraint ≤2.000 ký tự, không thêm nếu trùng phần tử cuối, lịch sử ≤20 khi thêm mới. PDF ưu tiên trang, fallback source_text rồi full_markdown; nguồn rỗng 422. Prompt yêu cầu ràng buộc mới thắng xung đột; dùng model đã chọn, budget trừ output, instructions/envelope và dự phòng 256 khi có window, tối đa ngưỡng map/reduce, <256 từ chối. `backend/app/api/solutions.py:14-22`; `backend/app/services/solution_workflow.py:22-77`; `backend/app/schemas/solution.py:4-18`.
- [I10] Refine validate JSON cấm extra, 1–3 options, hai chuỗi 1–12.000 ký tự; không có kiểm tra ngữ nghĩa ưu/nhược. Sau validation mới cấp UUID, lưu options/history/revision+1 cùng lúc; UPDATE theo project/id/revision và processed cho email, đòi đúng một dòng, rollback nếu lỗi. Response có resource_id, options có id, history và revision. CAS trích thứ hai: `backend/app/services/solution_workflow.py:78-100`; `backend/app/schemas/solution.py:4-29`.
- [I11] `/api/solutions/propose` là API khác nhận problem/context/constraints, parse báo cáo Markdown ba cấp ngắn/trung/dài, lưu SolutionRecord; không dùng CAS resource. `backend/app/api/solutions.py:25-64`; `backend/app/agents/solution_agent.py:136-179`.

### Inbox, phân loại và đồng bộ

- [I12] Bật Inbox chỉ chốt history_id, enabled_at, checkpoint; key SHA-256 theo mailbox; tắt AI/routing chuyển ai_pending sang review. Duyệt các trang history (messagesAdded hoặc INBOX labelsAdded); gộp ID, không tiến nếu thiếu metadata, lưu notification trước khi tiến cursor đã chặn theo profile. History 404: chỉ tìm Inbox còn hiện hữu từ max(enabled_at, checkpoint−48h), không phải quét toàn bộ lịch sử. `backend/app/services/inbox_routing.py:24-28,84-85,116-144,384-421,441-513`; `backend/app/database/models.py:48-65`.
- [I13] Metadata chỉ From, Subject cùng ID/nhãn/thời điểm/history; bỏ thư gửi bởi tài khoản, thiếu INBOX hoặc mang SENT/DRAFT/SPAM/TRASH khi phát hiện mới. Catalog lấy dự án chưa xóa; nhãn dự án phải trùng cả ID và tên đã fold, không tranh chấp. Nhãn lạ, nhiều nhãn hoặc mapping lỗi → review; một nhãn user hợp lệ có sẵn → labeled, không sửa Gmail. `backend/app/integrations/gmail.py:558-575`; `backend/app/services/inbox_routing.py:185-223,293-341,488-495`.
- [I14] Schema rule: 1+ điều kiện, cấm email cùng domain, wildcard domain/email không hợp lệ, IDNA ASCII và kiểm tra nhãn DNS; NFKC→strip→casefold; domain đúng bằng miền sau @ (không tự khớp subdomain), subject substring không bỏ dấu. Điều kiện trong rule AND, nhiều rule cùng project OR. Tối đa 30 luật, email/domain/subject dài tối đa 255/253/180. `backend/app/schemas/project.py:31-88`; `backend/app/services/inbox_routing.py:43-81,287-290`.
- [I15] Sau nhãn sẵn có: tập project khớp rule; chỉ nếu rỗng mới dùng tập membership theo sender. Không chọn luật đầu giữa nhiều project. Nhiều đích hoặc mapping thiếu → review, không gọi AI phá hòa. Không có đích mới xét AI, manual label là lựa chọn riêng của người dùng. Trước modify kiểm lại catalog, user label và metadata. `backend/app/services/inbox_routing.py:287-290,319-381,504-513,704-727`.
- [I16] AI tùy chọn; 1–24 user labels đủ điều kiện, nhiều nhất 3 thư/lượt AI; recheck mailbox/generation, job, nhãn, metadata trước/sau inference ngoài lock. Gửi subject ≤300, snippet ≤1.000, ID và tên nhãn ≤128 ký tự cho tên, không gửi toàn văn/PDF. Chọn model local hiện hành (ngoại lệ seed Ollama có điều kiện), không chọn fallback, chặn Ollama cloud/remote, pin IP loopback/LAN, không redirect/proxy; Ollama kiểm manifest weights. `backend/app/services/inbox_routing.py:20-27,432-435,516-569,591-629`; `backend/app/services/inbox_classifier.py:24-28,50-118,161-199`.
- [I17] AI trả JSON strict; confidence ≥0,90, ID trong ứng viên, 1–3 quotes (8–160 ký tự, sau fold còn ≥8 và ≥2 cụm chữ/số), từng quote phải nằm trong field khai báo. Lọc mẫu chỉ dẫn đáng ngờ, lỗi/timeout → không có nhãn. Timeout 12s/connect 3s, 64 KiB, tối đa 256 output/4.096 context. Điểm do mô hình cung cấp, không phải độ chính xác đo được. `backend/app/services/inbox_classifier.py:24-47,121-158,161-199`; `backend/app/services/inbox_routing.py:554-569`.
- [I18] Commit journal `uncertain/applying` với nhãn đích trước Gmail.modify; thêm nhãn đích, chỉ bỏ INBOX, kiểm giữ các nhãn khác. Có lỗi xác định sang review; kết quả không rõ thì đối soát bằng metadata, không tự lặp modify. `_finish` commit status done và timestamp đánh thức sync nếu nhãn liên kết project; nhãn user thường không đánh thức. `backend/app/services/inbox_routing.py:239-284,299-341`; `backend/app/integrations/gmail.py:589-594`.
- [I19] Poller lập lịch riêng discovery và AI mỗi phút; dispatcher dự án mặc định mỗi phút, khoảng sync theo project 60 phút (schema 30–720); có timestamp yêu cầu thì bỏ chờ interval. Job manual/auto dùng chung worker trong tiến trình, gộp nếu queued/running. CAS wake-up: đọc timestamp, rollback trước sync, limit=20, chỉ xóa đúng timestamp đã đọc khi không có lỗi save; lỗi analysis không giữ cờ. `backend/app/config.py:23-28`; `backend/app/schemas/project.py:75-88`; `backend/app/services/email_poller.py:21-36,59-79`; `backend/app/services/email_sync_jobs.py:16-44,47-71,74-86`.
- [I20] Sync nhãn xác thực Gmail, tra ID **hoặc** tên ở đường import (khác catalog Inbox); đọc nhiều trang, cả thư đã đọc, bỏ ID biết rồi. Khi Inbox routing tắt, thêm nguồn INBOX lọc thành viên; chỉ gắn nhãn khi không mang nhãn dự án khác, thành viên duy nhất; nhiều membership báo mơ hồ. Chống trùng DB theo project/source/provider_message_id; resume queued, không tự phát lại hàng error. `backend/app/services/email_ingest.py:163-197,221-256,269-326`; `backend/app/database/models.py:184-191,208-224`.

### Kiểm chứng bằng ca thử và đối chiếu báo cáo

- [I21] Loader test 5 trang, file sai chữ ký/rỗng/quá lớn, helper chunk; summary parser test 3 luận điểm, 2 cam kết, 2 hạn; map/reduce dùng mock; scan tạo hình chữ nhật không chữ và gọi agent riêng. Test ba cấp dùng agent propose, không phải phép thử CAS refine. `backend/tests/test_pdf_loader.py:51-89,105-130`; `backend/tests/test_summary_solution_agents.py:63-95,98-158`.
- [I22] Test dựng explicit thắng membership, thành viên duy nhất, mơ hồ, user label có sẵn, subdomain, nhãn excluded/self, giữ UNREAD; giả lập timeout sau Gmail đã sửa, poll sau chỉ đối soát; 404 recovery overlap và dedupe. `backend/tests/test_inbox_routing.py:106-147,150-174,204-227`. Test schema IDNA/Unicode, legacy update không xóa rule, wildcard/rule rỗng bị từ chối: `backend/tests/test_inbox_project_integration.py:23-46`.
- [I23] Classifier tests kiểm payload, quote giả, nhãn lạ, confidence thấp, extra key, mẫu chỉ dẫn, model không local và tag cloud; DNS mixed bị chặn, timeout không fallback. `backend/tests/test_inbox_classifier.py:30-70,99-132`. Test sync: routing bật chỉ import nhãn, wake-up vượt interval, hai DB sessions mô phỏng timestamp mới khi sync cũ đang chạy, so sánh riêng save/analysis. `backend/tests/test_inbox_project_integration.py:85-132`.
- [I24] Chỗ cần đọc có điều kiện: `docs/report/report/pages/body.tex:25-27` lược membership trước AI, nhãn có sẵn không nhất thiết rời Inbox và nhập nhãn không phải nguồn duy nhất khi tắt routing ([I13,I15,I18,I20]); `docs/report/report/pages/body.tex:31-35` đúng khi nói lớp trích xuất chung nhưng không phải pipeline summary chung cho attachment, cũng không bảo đảm mọi hàng cũ có nguồn nguyên văn ([I05–I10]). `docs/report/report/pages/body.tex:65-65` ca scan là lời gọi agent chứ không phải test upload endpoint ([I21]). Đây là chú thích phạm vi, không thay đổi bản gốc.

---

## Sổ chứng cứ mục 4 — từ chat tới tác động bên ngoài

Phạm vi: luồng chat dự án trong cây nguồn chính, không dùng bản sao worktree. Dòng của `body.tex` dưới đây là bản gốc trước khi tích hợp. Đối chiếu tĩnh mã nguồn và khẳng định trong mã kiểm thử; không chạy thử tài khoản thật. Sổ được lập trước phần bổ sung LaTeX.

- [T01] Bộ phân loại intent cũ có nhánh `EMAIL_SEND` gọi `compose_and_send`, nhưng endpoint chat dự án lấy lịch sử và gọi `run_project_chat`; API lịch trực tiếp cũ trả 410. Không đưa các intent/endpoint vào danh sách tool của model. `backend/app/agents/orchestrator.py:14-43`, `backend/app/agents/orchestrator.py:124-141`, `backend/app/api/chat.py:243-250`, `backend/app/api/chat.py:304-340`, `backend/app/api/calendar.py:77-95`.
- [T02] Đúng năm tên trong `ChatToolName` và union phân biệt theo `name`. JSON cấp ứng dụng (không phải function calling gốc), kiểu strict, cấm trường thừa, từ 1 tới 3 call mỗi thông điệp tool; JSON từ chối khóa lặp/số không hữu hạn; schema sai thì không thực thi lô. `backend/app/services/chat_runtime.py:1-5`, `backend/app/services/chat_runtime.py:40-112`, `backend/app/schemas/chat.py:6-8`, `backend/app/llm/json_output.py:5-14`, `backend/app/services/chat_runtime.py:572-586`.
- [T03] API nạp tối đa 12 tin từ DB, sắp lại thứ tự, không lấy lịch sử client làm thẩm quyền. Runtime giữ tối đa 8 **tin**, mỗi tin 650 ký tự, user/assistant; ngữ cảnh gồm request, giờ Việt Nam, catalog, nguồn @, người nhận khớp tin hiện tại, @all, tool gợi ý, bản xem trước các nháp. API chọn tối đa 8 nháp chưa duyệt không có event active, cùng phiên/dự án. `backend/app/api/chat.py:127-139`, `backend/app/api/chat.py:304-340`, `backend/app/services/chat_runtime.py:343-384`, `backend/app/services/chat_runtime.py:226-235`, `backend/app/services/chat_runtime.py:251-259`.
- [T04] Tối đa 30 resource ID, kiểm sở hữu theo dự án, PDF/email, tệp kèm được chọn hoặc mở rộng theo email; sau mở rộng tối đa 80 nguồn trước khi thêm memory. Memory ngày dự án nếu có được đưa trực tiếp vào evidence và có receipt `daily_memory`: không phải tool thứ sáu hay quyền đọc thêm Inbox. `backend/app/services/chat_runtime.py:184-223`, `backend/app/services/chat_runtime.py:345-360`, `backend/app/services/chat_runtime.py:425-436`.
- [T05] `search_sources(query)` 1–300 ký tự; so khớp token theo sự hiện diện trong cửa sổ 1.800, bước 1.600; tối đa 300.000 ký tự/nguồn và 4 kết quả trong ngân sách; payload evidence/nguồn/tài nguyên/trang/quote. `backend/app/services/chat_runtime.py:44-46`, `backend/app/services/chat_runtime.py:149-168`, `backend/app/services/chat_runtime.py:412-423`, `backend/app/services/chat_runtime.py:441-462`.
- [T06] `read_source(source_id,page?,offset=0)`; ID 1–30, trang ≥1, offset 0–2.000.000; chọn trang đầu phù hợp, lỗi ID/trang/cửa sổ rỗng; cửa sổ tối đa 1.800 ký tự, next_offset bước 1.600 hoặc null, mảng evidence có thể rỗng nếu hết ngân sách. `backend/app/services/chat_runtime.py:49-53`, `backend/app/services/chat_runtime.py:463-482`.
- [T07] `propose_calendar_drafts(request_quote,evidence_ids=[])`: trích 3–1.000 ký tự từ tin hiện tại (so chuỗi con sau chuẩn hóa khoảng trắng); tối đa 8 ID evidence đã biết, giữ lượt model cho final, chặn lượt nối chỉ có giờ khi đang có nháp. Prompt trích lịch riêng + kiểm danh sách ≤8, preview/count, saved=false, google_events_created=false. `backend/app/services/chat_runtime.py:56-60`, `backend/app/services/chat_runtime.py:113-117`, `backend/app/services/chat_runtime.py:529-560`.
- [T08] `update_calendar_draft_time(draft_id,request_quote,start_time?,end_time?)`: ID 1–36, trích 2–1.000; chỉ nháp chỉnh được, tối đa một thay đổi lịch thành công/lượt; phải có giờ HH:mm từ câu trích, không sửa cả ngày, end > start khi đủ; giờ 1–11 không có buổi chấp nhận cả hai cách hiểu. Đề nghị sửa mang ID và revision; lỗi stale hoặc đã có thao tác active trả 409, thành công tăng revision. `backend/app/services/chat_runtime.py:63-68`, `backend/app/services/chat_runtime.py:497-528`, `backend/app/services/calendar_workflow.py:119-130`, `backend/app/api/chat.py:357-364`.
- [T09] `compose_email_draft(request_quote,recipient_scope,to,subject,body)`; mặc định unspecified và []; phần trích 3–1.000, ≤30 địa chỉ nhập, tiêu đề 1–255 một dòng, thân 1–12.000 không rỗng. Địa chỉ tường minh phải có trong request; gộp @ đã khớp; @all hoặc scope project_members thêm thành viên đúng dự án, khử trùng. Giá trị scope do model chọn theo prompt, không có bộ chứng minh ngữ nghĩa. Kết quả count và sent=false; metadata trả UI có nháp thật. `backend/app/services/chat_runtime.py:71-80`, `backend/app/services/chat_runtime.py:233-235`, `backend/app/services/chat_runtime.py:348-352`, `backend/app/services/chat_runtime.py:483-496`, `backend/app/api/chat.py:337-340`, `backend/app/api/chat.py:365-389`.
- [T10] 8 lần gọi model kể cả trích lịch, 12 tool, tối đa 3 lượt sửa schema/citation, 20.000 ký tự evidence và 34.000 ký tự payload/transcript; không phải 3 lần retry mọi tool. ToolProblem trả mã, cách sửa và no_external_action; receipts lưu ID bằng chứng, nguồn, trang, số nháp, trạng thái/lỗi. Backend render citation thực qua evidence_id + quote_id; không kiểm chứng độc lập mọi kết luận ngữ nghĩa. Sau final hợp lệ API mới commit tin và nháp, kiểm lại dự án/phiên. `backend/app/services/chat_runtime.py:32-37`, `backend/app/services/chat_runtime.py:284-333`, `backend/app/services/chat_runtime.py:385-410`, `backend/app/services/chat_runtime.py:563-611`, `backend/app/services/chat_runtime.py:612-645`, `backend/app/api/chat.py:341-389`.
- [T11] Prompt trích lịch để trống giờ thiếu, tách hạn chót và sự kiện cả ngày; hàm chuyển đổi đánh dấu cần xác nhận nếu thiếu, nhiều ngày hoặc confidence <0,7; schema duyệt cần tiêu đề/ngày, giờ hợp lệ trừ cả ngày, ngày hạn chót nếu bật; dùng Asia/Ho_Chi_Minh. `backend/app/llm/prompts.py:89-102`, `backend/app/agents/calendar_agent.py:20-24`, `backend/app/agents/calendar_agent.py:207-232`, `backend/app/schemas/calendar.py:34-48`, `backend/app/schemas/calendar.py:69-115`.
- [T12] Nháp thư nằm trên metadata tin AI; trước khi gửi phải tra đúng chat trong dự án. API riêng nhận bản đã rà soát, phân biệt JSON và multipart; schema 1–500 người nhận đã chuẩn hóa, tiêu đề một dòng, body và HTML tùy chọn; làm sạch HTML, kiểm số lượng ≤20 và tổng ≤18 MiB, kiểm OAuth + tài khoản From, tạo MIME trước khi ghi lượt gửi. `backend/app/api/chat.py:102-124`, `backend/app/schemas/chat.py:24-42`, `backend/app/services/email_reply.py:173-182`, `backend/app/services/email_reply.py:247-289`, `backend/app/services/email_reply.py:366-404`.
- [T13] Khóa gửi chat là ID tin AI, RFC Message-ID ổn định; commit sending trước Gmail, lượt trùng trả trạng thái trừ failed được duyệt gửi lại. Gmail encode MIME base64url, users.messages.send(me) không retry, cần Gmail ID. Chỉ HTTP 400/401/403/404/413 bị phân loại failed; lỗi khác uncertain. Kiểm tra chỉ đọc in:sent rfc822msgid; đúng một kết quả đánh dấu sent và lưu Gmail ID/thread, không thấy hoặc mơ hồ vẫn uncertain. Khác với nhánh phản hồi theo phương án dùng request_id và so fingerprint. `backend/app/services/email_reply.py:185-193`, `backend/app/services/email_reply.py:226-237`, `backend/app/services/email_reply.py:324-347`, `backend/app/services/email_reply.py:350-363`, `backend/app/services/email_reply.py:384-430`, `backend/app/integrations/gmail.py:645-655`, `backend/app/integrations/gmail.py:670-678`.
- [T14] Hai bảng calendar_drafts/calendar_events, draft có revision và approved_event_id; event có status, stable_hash unique, google_event_id. Payload **của nháp** chỉ cho link khi confirmed. API `/events` và `/events/{id}/verify` có thể trả event_payload có google_link đã lưu kể cả sau khi verify thấy changed: không đồng nhất mọi link với biên nhận. `backend/app/database/models.py:131-169`, `backend/app/services/calendar_workflow.py:74-95`, `backend/app/services/calendar_workflow.py:181-188`, `backend/app/services/calendar_workflow.py:379-408`, `backend/app/api/calendar.py:87-112`.
- [T15] Duyệt truyền draft_id, expected_revision, allow_conflicts mặc định false; khóa RLock trong tiến trình; kiểm khoảng thời gian, RRULE, SHA256(project, tiêu đề casefold, start ISO), định nghĩa đóng băng; trùng nháp khác/khác định nghĩa/đang xóa thì 409. Khi chưa có record, đọc lịch primary trong đúng khung đang xét, bỏ transparent và so giao nhau với local pending/legacy; không khẳng định dò hết các lần lặp tương lai. Trùng mà chưa cho phép: 409; qua kiểm tra: tăng revision và commit pending với ID Google = UUID bỏ dấu gạch, trước cloud. `backend/app/schemas/calendar.py:123-131`, `backend/app/services/calendar_workflow.py:24-36`, `backend/app/services/calendar_workflow.py:197-235`, `backend/app/services/calendar_workflow.py:291-342`, `backend/app/integrations/google_calendar.py:364-381`.
- [T16] Google primary: đọc theo ID trước insert; ID đã có hoặc insert 409 chỉ được nhận lại nếu app_event_id khớp. Dịch vụ GET lại và so ID/trạng thái, lịch/giờ, mô tả, lặp, reminder, deadline và định danh ứng dụng/dự án; chỉ khớp mới confirmed + liên kết nháp. Mất phản hồi → pending; verify chỉ GET, trả local_only/not_found/found/changed, không tự tạo lại. Chỉ `found` có thể xác nhận pending. `backend/app/integrations/google_calendar.py:220-228`, `backend/app/integrations/google_calendar.py:294-333`, `backend/app/services/calendar_workflow.py:271-288`, `backend/app/services/calendar_workflow.py:343-370`, `backend/app/services/calendar_workflow.py:373-408`.
- [T17] Undo bằng DELETE theo event thuộc dự án: deleted thì không làm gì, legacy thiếu ID thì 409, commit deleting trước khi gọi Google; lỗi giữ deleting cho lần thử lại cùng ID, 404/410 ở provider được tính là đã vắng; cuối cùng gỡ approved_event_id, xóa hash, đánh dấu deleted, không xóa nháp. ICS chỉ xuất cho confirmed/legacy, không chứng minh ghi Google. `backend/app/api/calendar.py:92-95`, `backend/app/api/calendar.py:127-133`, `backend/app/services/calendar_workflow.py:411-430`, `backend/app/integrations/google_calendar.py:352-362`.
- [T18] OAuth gồm gmail.modify, gmail.send, calendar.events và định danh; callback khớp state, nonce, email_verified và owner nếu cấu hình, đủ scope và refresh token; backend cập nhật token Gmail/Calendar và làm mới client cache. Tác động đích là Gmail me/lịch primary của tài khoản kết nối, không phải tài khoản tách theo project. Trạng thái có token không là proof cho thư/event cụ thể. `backend/app/integrations/gmail.py:32-36`, `backend/app/integrations/gmail.py:645-655`, `backend/app/integrations/google_calendar.py:23-25`, `backend/app/integrations/google_calendar.py:312-319`, `backend/app/services/google_oauth.py:21-27`, `backend/app/services/google_oauth.py:92-103`, `backend/app/services/google_oauth.py:106-128`, `backend/app/services/google_oauth.py:155-210`.
- [T19] Đối chiếu văn bản cũ: tình huống người nhận và sent=false được fixture hai dự án kiểm cả input model; lần gửi lặp/timeout được mock, một lần dispatch. Lượt “cỡ 8h đi” fixture dùng 12 tin, model thấy tin thứ 5–12; 20:00 là do stub cấp, không chứng minh hiểu sáng/tối. Không có mâu thuẫn ở hai ví dụ; cần giới hạn câu về Google link vào payload **nháp**, khóa chỉ nội tiến trình. Không sửa body; phần bổ sung giải thích hai giới hạn. `docs/report/report/pages/body.tex:37-49`, `docs/report/report/pages/body.tex:64-70`, `backend/tests/test_chat_email_draft.py:23-76`, `backend/tests/test_chat_email_draft.py:79-132`, `backend/tests/test_chat_calendar_followup.py:14-64`, `backend/app/services/calendar_workflow.py:24-36`, `backend/app/services/calendar_workflow.py:74-83`, `backend/app/services/calendar_workflow.py:401-408`.

---

## Chứng cứ triển khai DeskHive

Kiểm tra tĩnh trên cây mã nguồn hiện tại, không chạy dịch vụ, OAuth, huấn luyện hay biên dịch. Đường dẫn tính từ gốc kho; `file:dòng–dòng` chỉ mã hoặc cấu hình làm căn cứ, không phải kết quả đo máy thật. Không đọc hay chép giá trị bí mật của bản cài cá nhân.

### Triển khai và OAuth

- [D01] Quy trình từ gốc kho, Compose v2, credentials, Test users, provider, mở UI/docs, kiểm tra log, dừng, cập nhật, chạy trực tiếp: `README.md:5-60`. Hai dịch vụ chứ không có PostgreSQL, Qdrant, Ollama hay training container: `docker-compose.yml:1-25`.
- [D02] Backend nhận `.env` qua `env_file`; `environment` ấn định bốn biến APP_NAME/DATABASE_URL/OLLAMA_BASE_URL/LLM_LOOPBACK_HOST. Hai cổng chỉ publish trên 127.0.0.1, dữ liệu bind-mount `./data:/app/data`, alias host-gateway, restart `unless-stopped`; API base của frontend là build arg có fallback: `docker-compose.yml:2-25`.
- [D03] Backend: Python 3.13 slim, `/app`, tzdata/DejaVu, pip requirements, Uvicorn `0.0.0.0:8000`, không có tham số chạy nhiều worker. Frontend: Node 24 Alpine, pnpm 12.15.0, frozen lockfile, ARG/ENV khi build; Nginx 1.28 Alpine phục vụ dist trên 80 với SPA fallback. `backend/Dockerfile:1-17`, `frontend/Dockerfile:1-16`, `frontend/nginx.conf:1-21`. Dev script Vite lắng nghe trên mọi giao diện, khác bind Docker: `frontend/package.json:3-10`. Kiểm tra sống backend (không chứng minh Google/AI đã nối): `backend/app/main.py:127-129`.
- [D04] Ví dụ cấu hình và các default phần cài đặt: `.env.example:1-55`, `backend/app/config.py:18-56`, `backend/app/config.py:88-90`. `VITE_API_BASE_URL` là URL mà **trình duyệt** dùng, không phải địa chỉ DNS giữa hai container: `frontend/src/lib/api-client.ts:1-13`, `frontend/Dockerfile:8-16`. Backend tìm tệp gốc, không ghi đè biến tiến trình, chế độ test bỏ dotenv: `backend/app/config.py:8-19`, `backend/app/config.py:107-121`.
- [D05] Lần đầu *thiếu bản ghi runtime* mới seed provider/mô hình; nếu có `LLM_BASE_URL` lấy `LLM_MODEL` và `LLM_PROTOCOL`, nếu không dùng Ollama; thông tin xác thực qua tên biến môi trường được đọc lúc lập header chứ không đóng băng giá trị trong DB: `backend/app/services/llm_settings.py:42-64`, `backend/app/llm/adapters.py:55-69`. Host gateway có thể thay host loopback của URL provider: `backend/app/llm/adapters.py:31-52`. `OLLAMA_HOST` là cấu hình dịch vụ **ngoài** Compose: `README.md:25-29`.
- [D06] Danh sách thực xin gồm **6** scope; hai scope Gmail và một Calendar được ghép với OIDC. Dùng nhãn, gửi thư, tra cứu/thêm/xóa sự kiện: `backend/app/integrations/gmail.py:32-35`, `backend/app/integrations/gmail.py:584-597`, `backend/app/integrations/gmail.py:646-653`, `backend/app/integrations/google_calendar.py:23-25`, `backend/app/integrations/google_calendar.py:200-224`, `backend/app/integrations/google_calendar.py:314-315`, `backend/app/integrations/google_calendar.py:350-358`, `backend/app/services/google_oauth.py:21-26`. Claims email/name, không lưu avatar Google: `backend/app/services/google_oauth.py:183-193`.
- [D07] Chỉ nhận frontend/callback cấu hình hợp lệ; HTTP chỉ loopback. Web kiểm tra đúng chuỗi URI trong credential, Desktop yêu cầu HTTP loopback, dùng đường `/`; pin auth/token endpoint Google: `backend/app/services/google_oauth.py:46-79`, `backend/app/services/google_oauth.py:106-119`, `backend/app/main.py:114-120`. Quy trình khai báo trên Google Cloud: `docs/google-oauth.md:5-18`.
- [D08] Start chuẩn hóa origin trước khi đặt cookie `soviec_oauth_state` (HttpOnly, SameSite=Lax, `/`, Secure theo HTTPS); redirect no-store/no-referrer. Nonce ngẫu nhiên, PKCE verifier tự sinh, offline + consent/select_account; optional login hint; tối đa 32 state trong RAM một tiến trình, hết hạn 600 giây. `backend/app/api/auth.py:36-57`, `backend/app/services/google_oauth.py:25-43`, `backend/app/services/google_oauth.py:106-128`.
- [D09] So khớp state/cookie constant-time, pop một lần, kiểm tra TTL/từ chối/kích thước code. Trao mã trực tiếp (30 giây); nhánh cảnh báo scope dùng token đã đổi, không đổi mã lần hai. Kiểm scope nghiệp vụ, refresh token và ID token; xác minh ID token theo client ID, nonce, email verified và tùy chọn ràng buộc OWNER_EMAIL. `backend/app/services/google_oauth.py:155-190`.
- [D10] `creds.to_json()` ghi cùng payload vào hai token backend, hồ sơ chỉ name/email/avatarUrl rỗng. Tệp tạm riêng qua mkstemp, fsync rồi replace từng tệp; khi OSError cố phục hồi các tệp đã thay, vô hiệu cache client. **Không có mã hóa Fernet trong luồng OAuth này** và không phải giao dịch chống mất điện toàn bộ ba tệp. `backend/app/services/google_oauth.py:131-151`, `backend/app/services/google_oauth.py:190-210`. Khởi tạo/refresh token cũng có đường ghi JSON thường: `backend/app/integrations/gmail.py:204-230`, `backend/app/integrations/google_calendar.py:54-80`, `backend/app/integrations/google_calendar.py:152-184`.
- [D11] Callback chỉ trả cờ `oauth=connected` hoặc `oauth_error` về URL cấu hình; xóa cookie, đặt no-store/no-referrer và chỉ log tên lớp của lỗi thư viện. Middleware làm sạch query cho access log Uvicorn, không bảo đảm log proxy/bên thứ ba; lỗi validation `/api/llm/` không echo input: `backend/app/api/auth.py:15-33`, `backend/app/api/auth.py:60-71`, `backend/app/main.py:72-98`.
- [D12] `/status` đọc tệp và scope, kết luận authenticated khi cả hai có token hợp lệ hoặc có refresh token; không phải cuộc gọi xác nhận token chưa bị Google thu hồi. Frontend xóa marker URL, chỉ vào workspace sau trạng thái backend; đăng xuất cục bộ không thu hồi quyền/không xóa token đồng bộ nền. `backend/app/services/google_oauth.py:82-103`, `frontend/src/lib/google-auth-api.ts:4-10`, `frontend/src/App.tsx:57-76`, `docs/google-oauth.md:18-33`.
- [D13] Mô hình một chủ máy, không phải xác thực API nhiều người dùng: loopback theo Compose, CORS wildcard, router được mount trực tiếp. `README.md:25-29`, `docker-compose.yml:11-16`, `docker-compose.yml:23-25`, `backend/app/main.py:49-69`. Provider secrets dùng Fernet, khóa từ biến hoặc `.master_key` trong `data/tokens` (thử chmod 0600 khi sinh), khác token Google: `backend/app/services/llm_settings.py:19-35`, `backend/app/security/token_store.py:20-69`.

### Kiểm kê môi trường, mặc định runtime và hiện vật máy chủ

- [D15] Toàn bộ trường BaseSettings: `backend/app/config.py:22-39` (APP_NAME, APP_ENV, OWNER_NAME, OWNER_EMAIL, EMAIL_POLLER_ENABLED, OLLAMA_BASE_URL, OLLAMA_MODEL, OLLAMA_TIMEOUT, LLM_BASE_URL, LLM_MODEL, LLM_PROTOCOL, LLM_API_KEY_ENV, LLM_TIMEOUT); `backend/app/config.py:40-57` (ALLOWED_SENDERS, CALENDAR_PROVIDER, CALENDAR_DEFAULT_REMINDER_MINUTES, CALENDAR_TIMEZONE, CALENDAR_API_TIMEOUT, GMAIL_API_TIMEOUT, GOOGLE_CREDENTIALS_PATH, GOOGLE_CALENDAR_TOKEN_PATH, GOOGLE_GMAIL_TOKEN_PATH, GMAIL_LABEL, GOOGLE_OAUTH_PORT, GOOGLE_OAUTH_REDIRECT_URI, GOOGLE_OAUTH_FRONTEND_URL); `backend/app/config.py:59-89` (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_PROJECT_ID, GOOGLE_GMAIL_REFRESH_TOKEN, GOOGLE_CALENDAR_REFRESH_TOKEN, GOOGLE_CREDENTIALS_JSON, GOOGLE_GMAIL_TOKEN_JSON, GOOGLE_CALENDAR_TOKEN_JSON, EMAIL_POLL_INTERVAL_MINUTES, PDF_MAX_SIZE_MB, PDF_MAX_PAGES, PDF_OCR_ENABLED, PDF_MAP_REDUCE_THRESHOLD_TOKENS, PDF_CHUNK_TOKENS, PDF_CHUNK_OVERLAP_TOKENS, DATABASE_URL). Parser liste, tri/dédoublonnage, unknown keys ignored: `backend/app/config.py:91-115`. Đối chiếu giá trị mẫu `.env.example:1-55` và bốn giá trị Compose ghi đè ở D02.
- [D16] Ngoài Settings: TOKEN_ENCRYPTION_KEY đọc thẳng ở D13; LLM_LOOPBACK_HOST dùng để sửa URL và đánh giá provider có cục bộ `backend/app/llm/adapters.py:31-52`, `backend/app/services/inbox_classifier.py:55-66`. Tên key tùy ý lưu trong provider, ví dụ CUSTOM_LLM_API_KEY, lấy giá trị động (D05). `frontend/src/lib/api-client.ts:1-5` và `frontend/src/lib/pdf-thumbnail-utils.ts:1-5`: VITE_API_BASE_URL do người vận hành đặt; BASE_URL là Vite built-in cho WASM, không phải env backend (`frontend/vite.config.ts:12-30`). OLLAMA_HOST là biến của Ollama bên ngoài (D05).
- [D17] Timeout LLM ưu tiên timeout lời gọi rồi LLM_TIMEOUT hoặc OLLAMA_TIMEOUT: `backend/app/llm/ollama.py:96`, `backend/app/llm/ollama.py:144`. Protocol hỗ trợ, cờ model, giới hạn, ràng buộc tên biến key và URL: `backend/app/schemas/llm.py:7-33`, `backend/app/schemas/llm.py:49-61`, `backend/app/schemas/llm.py:73-99`. Khởi tạo DB và poller: `backend/app/main.py:27-39`; metadata chủ máy `backend/app/main.py:101-106`; app name/status `backend/app/api/chat.py:403-417`.
- [D18] Chu kỳ khai báo 5 phút không đi vào scheduler thực: `backend/app/config.py:69-70`, `backend/app/services/email_poller.py:21-35`, `backend/app/services/email_poller.py:63-74`. Cấu hình dự án mới: nhãn trống, 60 phút (30–720), nhắc 30 (10/15/30/60), feedback bật, rules trống; mailbox Inbox/AI tắt: `backend/app/schemas/project.py:75-96`, `backend/app/database/models.py:38-54`. Gmail label và bộ lọc gửi mặc định: `backend/app/api/emails.py:163-168`, `backend/app/api/emails.py:195-207`. Timeout transport: `backend/app/integrations/gmail.py:365`, `backend/app/integrations/gmail.py:444`, `backend/app/integrations/google_calendar.py:184`.
- [D19] Calendar local dùng thư mục ICS, múi giờ Việt Nam cố định, dùng default reminder và gate provider khi sync ở tích hợp cũ: `backend/app/integrations/calendar.py:72-90`, `backend/app/integrations/calendar.py:107-123`, `backend/app/integrations/calendar.py:192-197`, `backend/app/integrations/calendar.py:235-245`. Workflow dự án dùng reminder của dự án: `backend/app/services/calendar_workflow.py:306`, `backend/app/services/calendar_workflow.py:333`. Cờ provider không làm login bỏ scope Calendar (D06); CALENDAR_TIMEZONE khai báo nhưng chưa thấy đường tiêu thụ tại các luồng này.
- [D20] Credential đường dẫn/root fallback mới hơn, JSON env hoặc thành phần client nếu thiếu, token bootstrap JSON trước rồi mới ghép ID/secret/refresh token khi chưa có tệp: `backend/app/integrations/gmail.py:193-230`, `backend/app/integrations/gmail.py:234-281`, `backend/app/integrations/google_calendar.py:47-122`. Port Desktop script `backend/app/integrations/google_calendar.py:167-181`; không điều khiển callback trình duyệt (D07).
- [D21] Giới hạn upload/page/OCR `backend/app/api/documents.py:58-74`, `backend/app/rag/pdf_loader.py:76-102`, `backend/app/rag/pdf_loader.py:110-117`, `backend/app/rag/pdf_loader.py:139-177`. OCR phụ thuộc engine bên ngoài, không mặc định có trong image D03. Token threshold/chunk/overlap, điều kiện kích cỡ: `backend/app/config.py:72-86`, `backend/app/services/document_processing.py:30`, `backend/app/agents/summary_agent.py:141`, `backend/app/agents/summary_agent.py:196-198`.
- [D22] SQLite file thật resolve từ root (trừ :memory:); project data gồm file paths và nội dung trích xuất: `backend/app/database/database.py:7-22`, `backend/app/database/database.py:35-76`. Documents theo project: `backend/app/api/documents.py:69-92`, attachments: `backend/app/services/email_ingest.py:177-189`; báo cáo Markdown: `backend/app/services/daily_overview.py:69-85`; PDF báo cáo cũ dùng đường tương đối CWD: `backend/app/services/pdf_generator.py:40-43`, `backend/app/api/emails.py:382-410`. ICS theo event: D19. Dữ liệu chờ xóa không phải thùng khôi phục: `backend/app/services/project_deletion.py:30-54`, `backend/app/services/project_deletion.py:63-98`.
- [D23] Mẫu ignore có `data/processed`, `data/emails_inbox`, bản xuất/tệp nhạy cảm, email attachments, deleted_projects, calendar và reports: `.gitignore:13-15`, `.gitignore:22-42`, `.gitignore:53-54`. Công cụ xuất phản hồi tùy chọn ghi `data/rl_dataset.jsonl` tương đối CWD, chọn dpo/grpo: `backend/app/rag/export_dataset.py:120-134`; mẫu đường dẫn này không được quy tắc ignore chuyên biệt bảo vệ. Host mount D02, bí mật D10, D13.
- [D24] Training nhánh hiện hành không có đường đọc env ứng dụng hay YAML trong trainer: script đọc hai JSONL cố định từ CWD, argparse ở cuối, hardcode LoRA/GRPO/4bit, train/save: `training/scripts/train_rl_grpo.py:25-54`, `training/scripts/train_rl_grpo.py:81-129`, `training/scripts/train_rl_grpo.py:131-162`. YAML là mô tả, không được nạp (`training/configs/grpo_config.yaml:4-42`); 7 target LoRA trong YAML nhưng 4 trong script. Exporter chỉ ghi Modelfile và in lệnh Ollama: `training/scripts/export_to_ollama.py:10-35`; không tự tạo GGUF, download hay đăng ký model trong ứng dụng. Không lấy cấu hình từ thư mục worktree nhánh khác.

### Đối chiếu bản thảo trước khi tích hợp

- [D14] `docs/report/report/pages/body.tex:7-21` (bản gốc): mục 2 mô tả SQLite/PDF/token nhưng chưa có bản đồ đường dẫn host, bản sao lưu và vật liệu khóa. `docs/report/report/pages/body.tex:51-59` (bản gốc): mục 5 chưa có thao tác/biến/scopes; nói biến mô hình chỉ dùng để seed là quá rộng (D05); raw localhost trong container là loopback nhưng adapter có ngoại lệ viết lại (D02,D05); dừng container không xóa bind mount (D02). `docs/report/report/pages/body.tex:72-74` kết thúc không có phụ lục C, `docs/report/shared/document.tex:1-8` chưa nạp longtable, `docs/report/shared/document.tex:22-24` chỉ input body. `docs/report/report/main.tex:1-2` chỉ đặt tiêu đề rồi input tài liệu chung. Số dòng body ở đây là mốc khảo sát trước thay đổi, không phải cam kết vị trí sau tích hợp.

---

## Kiểm kê chứng cứ kiểm thử DeskHive

Phạm vi: cây mã theo dõi bởi Git trên `main`, commit `861b59a71ffc00b30855e38851990705b917c17d`. Kiểm kê tĩnh bằng AST, không lấy tên test làm bằng chứng ca đã đạt. Mỗi Txx là một tệp; số sau dấu gạch là thứ tự định nghĩa, hậu tố a, b… ứng với từng bộ tham số theo thứ tự decorator. Ba SM là script chạy tay, không thuộc pytest.

**Đối soát phạm vi:** 21 mô-đun có 113 hàm test cấp mô-đun, 144 ca khai triển tĩnh. Không đếm hàm `test_db` lồng bên trong setup. `backend/tests/__init__.py` là tệp đánh dấu gói. `frontend/package.json:7–13` chỉ khai báo dev/build/preview/clean/lint; không tìm thấy suite frontend trong mã theo dõi. `.test()` của biểu thức chính quy và đặc tả bố cục không phải ca test. `training/scripts/reward_functions.py:6–84`, `train_rl_grpo.py:34`, `export_to_ollama.py:10` định nghĩa hàm thưởng, huấn luyện, xuất mô hình, không định nghĩa suite test. Kiểm tra xuất dữ liệu và API DPO nằm ở backend, không xác nhận chất lượng trọng số hoặc việc chạy GPU.

**S0 — setup chung:** `backend/tests/conftest.py:6–24`: chuyển vào thư mục tạm; SQLite tạm, poller tắt, lịch local, đường dẫn Google tạm; xóa giá trị cấu hình OAuth của môi trường, gán ROOT_DIR và khởi tạo DB. Đây là thiết lập khi nạp suite, không phải một DB mới cho từng ca. `tmp_path` cấp thư mục riêng, `monkeypatch` thay đối tượng/cấu hình trong phạm vi ca. Ba smoke không kế thừa S0.

**Cách đọc:** Các dòng điều kiện bên dưới bao gồm assert Python, pytest.raises và kiểm tra mock, kể cả bên trong nhánh/hàm giả. Số dòng là dòng gốc trong tệp nhóm. Biểu thức được chuẩn hóa theo AST, các literal dữ liệu mẫu được thay bằng ký hiệu; cùng ký hiệu trong một hàm là cùng giá trị gốc. Các điều kiện có thể chỉ áp dụng ở nhánh tương ứng. Các biến thể cùng hàm dùng chung danh sách điều kiện và fixture. Các mô tả là kỳ vọng của test, không phải cam kết hành vi triển khai.

### T01 — `backend/tests/test_agents_and_api.py`

- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 7.

#### T01-01 — Tình trạng máy chủ
- Mã nguồn: `backend/tests/test_agents_and_api.py:10–13` · `test_health_check`.
- Dựng: S0; Gọi API health qua TestClient.
- Kỳ vọng: HTTP 200, trạng thái ok.
- Điều kiện theo dòng:
  - 12: `assert response.status_code == 200`
  - 13: `assert response.json()['status'] == 'ok'`

#### T01-02 — Cấu hình tích hợp
- Mã nguồn: `backend/tests/test_agents_and_api.py:16–23` · `test_system_status`.
- Dựng: S0; Đọc API trạng thái hệ thống.
- Kỳ vọng: HTTP 200; có trạng thái Ollama, Gmail và lịch Google/local; không còn trường Outlook.
- Điều kiện theo dòng:
  - 18: `assert response.status_code == 200`
  - 20: `assert 'ollama_status' in data`
  - 21: `assert data.get('email_provider') == 'gmail'`
  - 22: `assert data.get('calendar_provider') in ['google', 'local']`
  - 23: `assert 'outlook_mode' not in data`

#### T01-03 — Tách suy nghĩ khỏi đáp án
- Mã nguồn: `backend/tests/test_agents_and_api.py:26–37` · `test_reasoning_trace_parsing`.
- Dựng: S0; Đưa văn bản có thẻ suy nghĩ vào bộ tách.
- Kỳ vọng: Phần phân tích nằm trong thought; content chỉ còn câu trả lời.
- Điều kiện theo dòng:
  - 36: `assert '[mẫu 1]' in thought`
  - 37: `assert content == '[mẫu 2]'`

#### T01-04 — Đọc JSON trong Markdown
- Mã nguồn: `backend/tests/test_agents_and_api.py:40–54` · `test_extract_json_from_markdown`.
- Dựng: S0; Bóc khối JSON chứa một cuộc họp.
- Kỳ vọng: Danh sách một phần tử, đúng tiêu đề và nhắc trước 15 phút.
- Điều kiện theo dòng:
  - 51: `assert isinstance(data, list)`
  - 52: `assert len(data) == 1`
  - 53: `assert data[0]['title'] == '[mẫu 1]'`
  - 54: `assert data[0]['reminder_minutes'] == 15`

#### T01-05 — Liệt kê lịch
- Mã nguồn: `backend/tests/test_agents_and_api.py:57–60` · `test_calendar_endpoints`.
- Dựng: S0; Gọi API danh sách sự kiện.
- Kỳ vọng: HTTP 200, thân trả về là danh sách.
- Điều kiện theo dòng:
  - 59: `assert response.status_code == 200`
  - 60: `assert isinstance(response.json(), list)`

#### T01-06 — Liệt kê thư mục
- Mã nguồn: `backend/tests/test_agents_and_api.py:63–68` · `test_email_folders_endpoint`.
- Dựng: S0; Gọi API thư mục email.
- Kỳ vọng: HTTP 200; danh sách folders không rỗng.
- Điều kiện theo dòng:
  - 65: `assert response.status_code == 200`
  - 67: `assert 'folders' in data`
  - 68: `assert len(data['folders']) > 0`
### T02 — `backend/tests/test_calendar_extraction.py`


#### T02-01 — Hiểu cách nói thời gian tiếng Việt
- Mã nguồn: `backend/tests/test_calendar_extraction.py:17–61` · `test_parse_vietnamese_datetime_expressions`.
- Dựng: S0; Cố định ngày tham chiếu; thử giờ tuyệt đối, tương đối và chuỗi trống.
- Kỳ vọng: Ngày, thứ và giờ khớp từng cụm; mốc ISO dùng múi giờ Việt Nam; chuỗi trống không cho ngày.
- Điều kiện theo dòng:
  - 23: `assert dt_iso is not None`
  - 24: `assert dt_iso.year == 2026 and dt_iso.month == 10 and (dt_iso.day == 5)`
  - 25: `assert dt_iso.hour == 14 and dt_iso.minute == 0`
  - 26: `assert str(dt_iso.tzinfo) == 'Asia/Ho_Chi_Minh'`
  - 30: `assert dt_tomorrow_afternoon is not None`
  - 31: `assert dt_tomorrow_afternoon.day == 6`
  - 32: `assert dt_tomorrow_afternoon.hour == 15`
  - 33: `assert dt_tomorrow_afternoon.minute == 30`
  - 37: `assert dt_next_friday is not None`
  - 38: `assert dt_next_friday.weekday() == 4`
  - 39: `assert dt_next_friday.day == 16`
  - 40: `assert dt_next_friday.hour == 9 and dt_next_friday.minute == 0`
  - 44: `assert dt_tomorrow_morning is not None`
  - 45: `assert dt_tomorrow_morning.day == 6`
  - 46: `assert dt_tomorrow_morning.hour == 8`
  - 50: `assert dt_specific is not None`
  - 51: `assert dt_specific.year == 2026 and dt_specific.month == 10 and (dt_specific.day == 20)`
  - 52: `assert dt_specific.hour == 14`
  - 56: `assert dt_tonight is not None`
  - 57: `assert dt_tonight.day == 5 and dt_tonight.hour == 20`
  - 60: `assert parse_vietnamese_datetime('[mẫu 1]', ref=ref_time) is None`
  - 61: `assert parse_vietnamese_datetime('[mẫu 2]', ref=ref_time) is None`

#### T02-02 — Ánh xạ tên trường lịch
- Mã nguồn: `backend/tests/test_calendar_extraction.py:64–81` · `test_calendar_event_schema_validation`.
- Dựng: S0; Khởi tạo schema với tên trường thay thế.
- Kỳ vọng: Giữ tiêu đề, giờ đầu/cuối, nhắc 45 phút, nguồn email, độ tin cậy 0,95 và múi giờ mặc định.
- Điều kiện theo dòng:
  - 75: `assert schema.title == '[mẫu 1]'`
  - 76: `assert schema.start == '[mẫu 2]'`
  - 77: `assert schema.end == '[mẫu 3]'`
  - 78: `assert schema.reminder_minutes == 45`
  - 79: `assert schema.source == 'email'`
  - 80: `assert schema.confidence == 0.95`
  - 81: `assert schema.timezone == 'Asia/Ho_Chi_Minh'`

#### T02-03 — Không tự đặt lịch mơ hồ
- Mã nguồn: `backend/tests/test_calendar_extraction.py:84–105` · `test_low_confidence_and_ambiguous_event_needs_confirmation`.
- Dựng: S0; LLM giả trả một sự kiện thiếu giờ, độ tin cậy thấp; bật tự đặt.
- Kỳ vọng: Trích một, đặt không sự kiện; một mục cần xác nhận kèm lý do.
- Điều kiện theo dòng:
  - 101: `assert len(res.extracted_events) == 1`
  - 102: `assert len(res.scheduled_events) == 0`
  - 103: `assert len(res.needs_confirmation) == 1`
  - 104: `assert res.needs_confirmation[0]['status'] == 'needs_confirmation'`
  - 105: `assert '[mẫu 1]' in res.needs_confirmation[0]['reason'] or '[mẫu 2]' in res.needs_confirmation[0]['reason']`

#### T02-04 — Mô phỏng đặt lịch
- Mã nguồn: `backend/tests/test_calendar_extraction.py:108–128` · `test_dry_run_does_not_create_ics`.
- Dựng: S0; LLM giả trả lịch đủ giờ; bật dry-run.
- Kỳ vọng: Một mục mô phỏng, trạng thái có dấu dry-run và đường dẫn ICS rỗng.
- Điều kiện theo dòng:
  - 125: `assert len(res.scheduled_events) == 1`
  - 127: `assert '[mẫu 1]' in evt.status_message`
  - 128: `assert evt.ics_file == '[mẫu 2]'`

#### T02-05 — ICS và chống trùng
- Mã nguồn: `backend/tests/test_calendar_extraction.py:131–167` · `test_ics_generation_vtimezone_and_deduplication`.
- Dựng: S0; Tạo hai lần cùng hẹn theo múi giờ Việt Nam; đọc tệp đầu.
- Kỳ vọng: Tệp tồn tại, có múi giờ, giờ bắt đầu và báo trước 30 phút; lần hai trùng cùng ID.
- Điều kiện theo dòng:
  - 144: `assert res1['success'] is True`
  - 146: `assert ics_path.exists()`
  - 149: `assert '[mẫu 1]' in ics_content`
  - 150: `assert '[mẫu 2]' in ics_content`
  - 151: `assert '[mẫu 3]' in ics_content`
  - 152: `assert '[mẫu 4]' in ics_content`
  - 153: `assert '[mẫu 5]' in ics_content`
  - 162: `assert res2['is_duplicate'] is True`
  - 163: `assert res2['event']['id'] == res1['event']['id']`
### T03 — `backend/tests/test_calendar_providers.py`


#### T03-01 — Thêm sự kiện Google
- Mã nguồn: `backend/tests/test_calendar_providers.py:10–61` · `test_google_calendar_provider_create_and_duplicate`.
- Dựng: S0; Giả API sự kiện; tìm theo hash trước và sau lần tạo.
- Kỳ vọng: Lần đầu insert đúng tiêu đề, nhắc 20 phút và hash; lần sau trả trùng cùng ID.
- Điều kiện theo dòng:
  - 40: `assert res['success'] is True`
  - 41: `assert res['event_id'] == '[mẫu 1]'`
  - 42: `assert res['is_duplicate'] is False`
  - 43: `assert mock_events.insert.called`
  - 48: `assert body['summary'] == '[mẫu 2]'`
  - 49: `assert body['reminders']['overrides'] == [{'method': 'popup', 'minutes': 20}]`
  - 50: `assert body['[mẫu 3]']['private']['stable_hash'] == '[mẫu 4]'`
  - 60: `assert res_dup['is_duplicate'] is True`
  - 61: `assert res_dup['event_id'] == '[mẫu 1]'`

#### T03-02 — Xóa lịch từ xa
- Mã nguồn: `backend/tests/test_calendar_providers.py:64–74` · `test_google_calendar_provider_delete`.
- Dựng: S0; Giả dịch vụ Google rồi xóa theo ID.
- Kỳ vọng: Trả thành công và gọi thao tác delete.
- Điều kiện theo dòng:
  - 73: `assert success is True`
  - 74: `assert mock_events.delete.called`

#### T03-03 — Đọc lịch từ xa
- Mã nguồn: `backend/tests/test_calendar_providers.py:77–97` · `test_google_calendar_provider_list_events`.
- Dựng: S0; Giả phản hồi danh sách một sự kiện.
- Kỳ vọng: Một phần tử với đúng ID và tiêu đề mẫu.
- Điều kiện theo dòng:
  - 95: `assert len(events) == 1`
  - 96: `assert events[0]['id'] == '[mẫu 1]'`
  - 97: `assert events[0]['summary'] == '[mẫu 2]'`

#### T03-04 — Phân biệt lỗi tra lịch bận
- Mã nguồn: `backend/tests/test_calendar_providers.py:104–115` · `test_conflict_check_distinguishes_reconnect_from_retry`.
- Dựng: S0; Giả lỗi khi liệt kê lịch Google của bản nháp.
- Kỳ vọng: HTTPException đúng loại lỗi; không truy vấn DB thay thế.
- Biến thể (decorator tại dòng 100–103):
  - T03-04a: quyền bị từ chối → 401.
  - T03-04b: refresh hết hiệu lực → 401.
  - T03-04c: refresh lỗi tạm thời → 503.
  - T03-04d: hết thời gian → 503.
- Điều kiện theo dòng:
  - 112: `pytest.raises(HTTPException)`
  - 114: `assert exc.value.status_code == status`
  - 115: `db.query.assert_not_called()`
### T04 — `backend/tests/test_calendar_service.py`


#### T04-01 — Mã hóa sự kiện thành ICS
- Mã nguồn: `backend/tests/test_calendar_service.py:8–31` · `test_calendar_event_and_ics_generation`.
- Dựng: S0; Dựng sự kiện rồi tạo nội dung ICS.
- Kỳ vọng: Có biên lịch/sự kiện, tiêu đề, múi giờ và báo hiển thị trước 30 phút.
- Điều kiện theo dòng:
  - 23: `assert '[mẫu 1]' in ics`
  - 24: `assert '[mẫu 2]' in ics`
  - 25: `assert '[mẫu 3]' in ics`
  - 26: `assert '[mẫu 4]' in ics`
  - 27: `assert '[mẫu 5]' in ics`
  - 28: `assert '[mẫu 6]' in ics`
  - 29: `assert '[mẫu 7]' in ics`
  - 30: `assert '[mẫu 8]' in ics`
  - 31: `assert 'Asia/Ho_Chi_Minh' in ics`

#### T04-02 — Tạo lịch qua dịch vụ
- Mã nguồn: `backend/tests/test_calendar_service.py:34–44` · `test_calendar_service_create`.
- Dựng: S0; Gọi tạo với tiêu đề, thời điểm và nhắc 45 phút.
- Kỳ vọng: Báo thành công, giữ tiêu đề và số phút, trả khóa đường dẫn ICS.
- Điều kiện theo dòng:
  - 41: `assert res['success'] is True`
  - 42: `assert res['event']['reminder_minutes'] == 45`
  - 43: `assert res['event']['title'] == '[mẫu 1]'`
  - 44: `assert 'ics_path' in res`

#### T04-03 — Nhận ra hẹn đã có
- Mã nguồn: `backend/tests/test_calendar_service.py:47–64` · `test_calendar_service_deduplication`.
- Dựng: S0; Tạo lại cùng sự kiện.
- Kỳ vọng: Lần đầu mới, lần hai trùng; cả hai phản hồi thành công.
- Điều kiện theo dòng:
  - 55: `assert res1['success'] is True`
  - 56: `assert res1.get('is_duplicate', False) is False`
  - 63: `assert res2['success'] is True`
  - 64: `assert res2.get('is_duplicate') is True`

#### T04-04 — Trạng thái tích hợp lịch
- Mã nguồn: `backend/tests/test_calendar_service.py:67–70` · `test_google_calendar_status`.
- Dựng: S0; Đọc trạng thái Google Calendar.
- Kỳ vọng: Có hai khóa cấu hình và xác thực; không yêu cầu đã kết nối.
- Điều kiện theo dòng:
  - 69: `assert 'configured' in status`
  - 70: `assert 'authenticated' in status`
### T05 — `backend/tests/test_chat_attachments.py`


#### T05-01 — Đúng người nhận và công cụ
- Mã nguồn: `backend/tests/test_chat_attachments.py:15–50` · `test_chat_uses_inline_recipients_and_requested_tool`.
- Dựng: S0 + `monkeypatch`; Chat với người nhận nội tuyến và yêu cầu soạn; chặn lời gọi mô hình.
- Kỳ vọng: Đúng công cụ và hai người nhận, không chọn nguồn; nháp có đúng danh sách nhận.
- Điều kiện theo dòng:
  - 47: `assert inputs[0]['requested_tools'] == ['compose_email_draft']`
  - 48: `assert inputs[0]['recipient_emails'] == ['[mẫu 1]', '[mẫu 2]']`
  - 49: `assert inputs[0]['selected_sources'] == []`
  - 50: `assert result.email_draft.to == ['[mẫu 1]', '[mẫu 2]']`

#### T05-02 — Giới hạn nguồn được nhắc
- Mã nguồn: `backend/tests/test_chat_attachments.py:53–92` · `test_chat_marks_mentioned_mail_and_pdf_without_duplicating_email_attachments`.
- Dựng: S0 + `monkeypatch`; Dựng thư và PDF, thử chọn riêng/chung và nguồn không tồn tại.
- Kỳ vọng: Cờ nhắc và danh sách nguồn đúng; không nhân đôi tệp từ thư; nguồn sai trả 404.
- Điều kiện theo dòng:
  - 82–84: `assert [(row['name'], row['mentioned']) for row in inputs[-1]['selected_sources']] == [('[mẫu 1]', True), ('[mẫu 2]', True), ('[mẫu 3]', False)]`
  - 86: `assert [row['mentioned'] for row in inputs[-1]['selected_sources']] == [True, True]`
  - 88: `assert [row['name'] for row in inputs[-1]['selected_sources']] == ['[mẫu 1]']`
  - 90: `pytest.raises(HTTPException)`
  - 92: `assert exc.value.status_code == 404`
### T06 — `backend/tests/test_chat_calendar_followup.py`


#### T06-01 — Sửa giờ nháp hiện tại
- Mã nguồn: `backend/tests/test_chat_calendar_followup.py:14–64` · `test_time_followup_updates_existing_draft_with_eight_recent_messages`.
- Dựng: S0 + `monkeypatch`; SQLite có một nháp và 12 tin; mô hình giả thử tạo rồi sửa giờ.
- Kỳ vọng: Chỉ tám tin cuối; lần tạo bị chặn, nháp giữ ID/ngày, đổi giờ đầu, giờ cuối rỗng, phiên bản 2.
- Điều kiện theo dòng:
  - 55: `assert [entry['content'] for entry in model_inputs[0]['history_untrusted']] == [str(index) for index in range(4, 12)]`
  - 56: `assert model_inputs[1]['tool_results_untrusted'][0]['result']['error']['code'] == 'time_followup'`
  - 57: `assert model_inputs[2]['tool_results_untrusted'][-1]['result']['draft_previews'][0]['start_time'] == '[mẫu 1]'`
  - 58: `assert db.query(CalendarDraftRecord).count() == 1`
  - 60–62: `assert (updated['title'], updated['date'], updated['start_time'], updated['end_time']) == ('[mẫu 2]', '[mẫu 3]', '[mẫu 1]', '[mẫu 4]')`
  - 63: `assert response.calendar_data['drafts'][0]['id'] == draft.id`
  - 64: `assert draft.revision == 2`
### T07 — `backend/tests/test_chat_email_draft.py`


#### T07-01 — Soạn nháp theo thành viên
- Mã nguồn: `backend/tests/test_chat_email_draft.py:24–76` · `test_chat_email_draft_uses_project_members_and_persists_in_history`.
- Dựng: S0 + `monkeypatch`; Dựng dự án, lịch sử và phản hồi công cụ giả.
- Kỳ vọng: Không lộ địa chỉ thành viên trong đầu vào mô hình; chặn người nhận không trích dẫn; ghi lịch sử nháp chưa gửi.
- Biến thể (decorator tại dòng 23):
  - T07-01a: không nhắc cả nhóm.
  - T07-01b: nhắc cả nhóm.
- Điều kiện theo dòng:
  - 64: `assert inputs[0]['all_project_members'] is group_mention`
  - 65: `assert '[mẫu 1]' not in json.dumps(inputs)`
  - 66: `assert inputs[1]['tool_results_untrusted'][0]['result']['error']['code'] == 'unquoted_recipient'`
  - 68: `assert receipt == {'status': 'email_draft_prepared', 'recipient_count': 1, 'sent': False}`
  - 69–72: `assert response.email_draft.model_dump(exclude={'id', 'status', 'error', 'body_html', 'files'}) == {'to': ['[mẫu 1]'], 'subject': '[mẫu 2]', 'body': '[mẫu 3]', 'all_project_members': group_mention}`
  - 74: `assert _format_message_item(record, db).email_draft == response.email_draft`
  - 76: `assert _format_message_item(user_message, db).inline_references == (['[mẫu 4]'] if group_mention else [])`

#### T07-02 — Gửi một lần và đối soát
- Mã nguồn: `backend/tests/test_chat_email_draft.py:80–132` · `test_send_reviewed_chat_email_once_and_reconcile`.
- Dựng: S0 + `monkeypatch`; Gửi lại bản duyệt; mô phỏng kết quả Gmail, rồi tra trạng thái.
- Kỳ vọng: Sai phạm vi trả 404; chỉ gửi một lần; sau đối soát lịch sử ghi đã gửi, giữ bản văn bản và HTML đã lọc.
- Biến thể (decorator tại dòng 79):
  - T07-02a: gửi được xác nhận ngay → sent.
  - T07-02b: chưa rõ kết quả → uncertain rồi sent.
- Điều kiện theo dòng:
  - 109: `pytest.raises(HTTPException)`
  - 111: `assert exc.value.status_code == 404`
  - 113: `assert first.status == ('uncertain' if uncertain else 'sent')`
  - 114: `assert first.to == reviewed.to and first.body == reviewed.body`
  - 116: `assert repeated.status == first.status`
  - 117: `assert check_chat_email(db, project.id, message.id).status == 'sent'`
  - 118: `assert _format_message_item(message, db).email_draft.status == 'sent'`
  - 120: `assert history['id'] == message.id and history['status'] == 'sent'`
  - 121: `assert history['cc'] == history['files'] == history['links'] == []`
  - 122: `sender.assert_called_once()`
  - 124: `assert mime['Message-ID'] == f'[mẫu 1]{message.id}[mẫu 2]'`
  - 125: `assert mime.get_content_type() == '[mẫu 3]'`
  - 126: `assert mime.get_body(('plain',)).get_content().strip() == reviewed.body`
  - 128: `assert '[mẫu 4]' in html and '[mẫu 5]' in html`
  - 129: `assert not any((marker in html for marker in ('onclick', '[mẫu 6]', '[mẫu 7]', '[mẫu 8]')))`
  - 130: `assert first.body_html == html.strip()`
  - 131: `assert history['body_html'] == first.body_html`
  - 132: `assert check_sent.call_count == int(uncertain)`

#### T07-03 — Bảo toàn MIME thư trả lời
- Mã nguồn: `backend/tests/test_chat_email_draft.py:135–148` · `test_reviewed_reply_keeps_html_plain_text_and_attachments`.
- Dựng: S0 + `monkeypatch`; Dựng thư trả lời đã duyệt có liên kết và một tệp; bắt MIME.
- Kỳ vọng: Phần plain đúng nội dung, HTML giữ liên kết, đúng tên tệp đính kèm.
- Điều kiện theo dòng:
  - 146: `assert mime.get_body(('plain',)).get_content().strip() == req.body`
  - 147: `assert '[mẫu 1]' in mime.get_body(('html',)).get_content()`
  - 148: `assert [item.get_filename() for item in mime.iter_attachments()] == ['[mẫu 2]']`

#### T07-04 — Gửi kèm tệp tải lên
- Mã nguồn: `backend/tests/test_chat_email_draft.py:151–186` · `test_chat_send_endpoint_uploads_file_and_keeps_it_in_history`.
- Dựng: S0 + `monkeypatch`; Gửi multipart đến API chat, bắt bản MIME.
- Kỳ vọng: HTTP 200, metadata tệp khớp; MIME giữ tên và byte gốc.
- Điều kiện theo dòng:
  - 182: `assert response.status_code == 200, response.text`
  - 183: `assert response.json()['files'] == [{'id': '[mẫu 1]', 'name': '[mẫu 2]', 'size_bytes': len('[mẫu 3]'.encode())}]`
  - 185: `assert attachment.get_filename() == '[mẫu 2]'`
  - 186: `assert attachment.get_payload(decode=True) == '[mẫu 3]'.encode()`
### T08 — `backend/tests/test_chat_sessions.py`

- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 8.

#### T08-01 — Vòng đời phiên chat
- Mã nguồn: `backend/tests/test_chat_sessions.py:11–44` · `test_chat_session_crud`.
- Dựng: S0; Tạo, liệt kê, đổi tên, xem chi tiết và xóa phiên qua API.
- Kỳ vọng: Phiên có trong danh sách; tên mới được lưu, lịch sử ban đầu rỗng; đọc sau xóa trả 404.
- Điều kiện theo dòng:
  - 14: `assert res.status_code == 200`
  - 16: `assert sess['title'] == '[mẫu 1]'`
  - 21: `assert res_list.status_code == 200`
  - 23: `assert any((s['id'] == sess_id for s in items))`
  - 27: `assert res_patch.status_code == 200`
  - 28: `assert res_patch.json()['title'] == '[mẫu 2]'`
  - 32: `assert res_detail.status_code == 200`
  - 34: `assert detail['session']['title'] == '[mẫu 2]'`
  - 35: `assert len(detail['messages']) == 0`
  - 39: `assert res_del.status_code == 200`
  - 40: `assert res_del.json()['success'] is True`
  - 44: `assert res_not_found.status_code == 404`

#### T08-02 — Giữ lịch sử nhiều lượt
- Mã nguồn: `backend/tests/test_chat_sessions.py:48–94` · `test_chat_endpoint_persistence`.
- Dựng: S0; Giả bộ định tuyến; gửi hai lượt vào cùng phiên. Decorator: `patch('app.api.chat.orchestrator.route_and_execute')`.
- Kỳ vọng: Giữ ID, nội dung và vai trò; lưu suy nghĩ và agent, số tin tăng từ hai lên bốn.
- Điều kiện theo dòng:
  - 59: `assert res.status_code == 200`
  - 61: `assert 'session_id' in data`
  - 63: `assert sess_id is not None`
  - 64: `assert data['response'] == '[mẫu 1]'`
  - 68: `assert res_detail.status_code == 200`
  - 70: `assert len(detail['messages']) == 2`
  - 71: `assert detail['messages'][0]['role'] == 'user'`
  - 72: `assert detail['messages'][0]['content'] == prompt`
  - 73: `assert detail['messages'][1]['role'] == 'ai'`
  - 74: `assert detail['messages'][1]['content'] == '[mẫu 1]'`
  - 75: `assert detail['messages'][1]['thinking_process'] == '[mẫu 2]'`
  - 76: `assert 'advisor' in detail['messages'][1]['agents_invoked']`
  - 85: `assert res2.status_code == 200`
  - 86: `assert res2.json()['session_id'] == sess_id`
  - 91: `assert len(detail2['messages']) == 4`
### T09 — `backend/tests/test_email_folders_and_digest.py`

- Fixture `clean_db` (24–31): Khởi tạo DB, xóa quy tắc thư mục và thư đã xử lý trước mỗi hàm. Tự áp dụng.
- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 20.

#### T09-01 — Đọc mức khẩn từ phân tích
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:34–75` · `test_urgency_parsing_accuracy`.
- Dựng: S0 + `clean_db`; Phân tích bốn mẫu có mức độ khác nhau.
- Kỳ vọng: Phân đúng thấp, trung bình, cao, khẩn; mẫu sự cố bật cờ vấn đề.
- Điều kiện theo dòng:
  - 48: `assert res_low['urgency'] == '[mẫu 1]', f"[mẫu 2]{res_low['urgency']}[mẫu 3]"`
  - 49: `assert res_low['category'] == '[mẫu 4]'`
  - 58: `assert res_med['urgency'] == '[mẫu 5]'`
  - 66: `assert res_high['urgency'] == '[mẫu 6]'`
  - 74: `assert res_urgent['urgency'] == '[mẫu 7]'`
  - 75: `assert res_urgent['has_issue'] is True`

#### T09-02 — Nhận dạng danh mục
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:78–89` · `test_category_parsing`.
- Dựng: S0 + `clean_db`; Đưa ba thư nộp bài, thông báo và câu hỏi vào bộ phân tích.
- Kỳ vọng: Trả lần lượt Nộp bài, Học vụ, Thắc mắc.
- Điều kiện theo dòng:
  - 81: `assert res['category'] == '[mẫu 1]'`
  - 85: `assert res2['category'] == '[mẫu 2]'`
  - 89: `assert res3['category'] == '[mẫu 3]'`

#### T09-03 — Ghép quy tắc thư mục
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:92–146` · `test_match_folder_rule`.
- Dựng: S0 + `clean_db`; Lưu quy tắc từ khóa/tên miền; thử ba thư.
- Kỳ vọng: Người gửi khớp hoặc có từ khóa đều vào thư mục; thư ngoài quy tắc không khớp.
- Điều kiện theo dòng:
  - 116: `assert matched is not None`
  - 117: `assert matched.folder_name == '[mẫu 1]'`
  - 130: `assert matched2 is not None`
  - 131: `assert matched2.folder_name == '[mẫu 1]'`
  - 144: `assert matched3 is None`

#### T09-04 — Quản lý quy tắc qua API
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:149–186` · `test_folder_rules_api_crud`.
- Dựng: S0 + `clean_db`; Tạo quy tắc, đọc danh sách và thư mục rồi xóa.
- Kỳ vọng: Hiện đúng một quy tắc và tên thư mục; sau xóa danh sách trống.
- Điều kiện theo dòng:
  - 160: `assert res.status_code == 200`
  - 162: `assert data['success'] is True`
  - 163: `assert data['rule']['folder_name'] == '[mẫu 1]'`
  - 168: `assert list_res.status_code == 200`
  - 170: `assert len(rules) == 1`
  - 171: `assert rules[0]['folder_name'] == '[mẫu 1]'`
  - 175: `assert folders_res.status_code == 200`
  - 177: `assert '[mẫu 1]' in f_data['folders']`
  - 181: `assert del_res.status_code == 200`
  - 182: `assert del_res.json()['success'] is True`
  - 186: `assert len(list_after) == 0`

#### T09-05 — Tóm tắt PDF của thư
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:189–231` · `test_email_pdf_attachment_summarization`.
- Dựng: S0 + `clean_db`; Dựng thư có PDF và giả kết quả phân tích.
- Kỳ vọng: Tên PDF, chi tiết tóm tắt, mức thấp và loại nộp bài khớp.
- Điều kiện theo dòng:
  - 228: `assert analyzed.pdf_filename == '[mẫu 1]'`
  - 229: `assert '[mẫu 2]' in analyzed.pdf_summary`
  - 230: `assert analyzed.urgency == '[mẫu 3]'`
  - 231: `assert analyzed.category == '[mẫu 4]'`

#### T09-06 — Tổng hợp thư và xuất PDF
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:234–342` · `test_daily_digest_api_and_pdf_generation`.
- Dựng: S0 + `tmp_path`, `clean_db`; Dựng 30 thư trong bốn nhóm; tạo báo cáo, đọc PDF và gọi tải.
- Kỳ vọng: Tổng nhóm 10/8/5/7, bảy khẩn, mười PDF; có hành động, tiêu đề và ít nhất một trang; tải đúng MIME, trên 2.000 byte.
- Điều kiện theo dòng:
  - 307: `assert len(simulated_emails) == 30`
  - 311: `assert digest['total_emails'] == 30`
  - 312: `assert len(digest['categories']['[mẫu 1]']) == 10`
  - 313: `assert len(digest['categories']['[mẫu 2]']) == 8`
  - 314: `assert len(digest['categories']['[mẫu 3]']) == 5`
  - 315: `assert len(digest['categories']['[mẫu 4]']) == 7`
  - 316: `assert digest['urgent_count'] == 7`
  - 317: `assert digest['pdf_count'] == 10`
  - 318: `assert len(digest['action_items']) > 0`
  - 326: `assert pdf_out.exists()`
  - 327: `assert pdf_out.stat().st_size > 2000`
  - 332: `assert len(doc) >= 1`
  - 335: `assert '[mẫu 5]' in normalized_text`
  - 340: `assert dl_res.status_code == 200`
  - 341: `assert dl_res.headers['[mẫu 6]'] == '[mẫu 7]'`
  - 342: `assert len(dl_res.content) > 2000`

#### T09-07 — Lưu kết quả phân tích
- Mã nguồn: `backend/tests/test_email_folders_and_digest.py:345–405` · `test_email_persistence_and_retrieval_retention`.
- Dựng: S0 + `clean_db`; Giả thư Gmail và phân tích; gọi API xử lý rồi đọc lại từ DB qua API.
- Kỳ vọng: Một mục giữ ID, tóm tắt, mức độ, loại, người gửi và thư mục.
- Điều kiện theo dòng:
  - 385: `assert res.status_code == 200`
  - 387: `assert 'items' in data`
  - 388: `assert len(data['items']) == 1`
  - 390: `assert '[mẫu 1]' in item['summary']`
  - 394: `assert get_res.status_code == 200`
  - 396: `assert db_data['total'] == 1`
  - 400: `assert saved_item['id'] == '[mẫu 2]'`
  - 401: `assert '[mẫu 1]' in saved_item['summary']`
  - 402: `assert saved_item['urgency'] == '[mẫu 3]'`
  - 403: `assert saved_item['category'] == '[mẫu 4]'`
  - 404: `assert '[mẫu 5]' in saved_item['sender']`
  - 405: `assert saved_item['folder'] == 'INBOX'`
### T10 — `backend/tests/test_email_polling.py`

- Fixture `setup_db` (17–24): Khởi tạo DB, xóa bảng thư đã xử lý trước mỗi hàm. Tự áp dụng.

#### T10-01 — Đọc EML nhiều phần
- Mã nguồn: `backend/tests/test_email_polling.py:27–57` · `test_eml_parser_multipart_with_pdf_attachment`.
- Dựng: S0 + `setup_db`; Tạo email MIME có nội dung và một PDF.
- Kỳ vọng: ID, chủ đề, người gửi và nội dung đúng; một tệp PDF đúng tên và byte.
- Điều kiện theo dòng:
  - 49: `assert parsed.id == '[mẫu 1]'`
  - 50: `assert parsed.subject == '[mẫu 2]'`
  - 51: `assert parsed.sender_email == '[mẫu 3]'`
  - 52: `assert '[mẫu 4]' in parsed.body`
  - 53: `assert parsed.has_attachments is True`
  - 54: `assert len(parsed.attachments) == 1`
  - 55: `assert parsed.attachments[0].filename == '[mẫu 5]'`
  - 56: `assert parsed.attachments[0].is_pdf is True`
  - 57: `assert parsed.attachments[0].data == pdf_content`

#### T10-02 — Đọc thư và tệp Gmail
- Mã nguồn: `backend/tests/test_email_polling.py:60–115` · `test_gmail_service_fetch_and_attachment`.
- Dựng: S0 + `setup_db`; Giả lấy thư Gmail và dữ liệu đính kèm.
- Kỳ vọng: Nhận một thư đúng metadata/nội dung; PDF giải mã đúng tên, loại và byte.
- Điều kiện theo dòng:
  - 105: `assert len(emails) == 1`
  - 107: `assert msg.id == '[mẫu 1]'`
  - 108: `assert msg.subject == '[mẫu 2]'`
  - 109: `assert msg.sender_email == '[mẫu 3]'`
  - 110: `assert '[mẫu 4]' in msg.body`
  - 111: `assert msg.has_attachments is True`
  - 112: `assert len(msg.attachments) == 1`
  - 113: `assert msg.attachments[0].filename == '[mẫu 5]'`
  - 114: `assert msg.attachments[0].is_pdf is True`
  - 115: `assert msg.attachments[0].data == '[mẫu 6]'`

#### T10-03 — Không xử lý lại thư cũ
- Mã nguồn: `backend/tests/test_email_polling.py:118–158` · `test_email_poller_deduplication_and_processing`.
- Dựng: S0 + `tmp_path`, `setup_db`; Quét hai vòng cùng thư, giả tác vụ trích lịch.
- Kỳ vọng: Vòng đầu xử lý một thư và gọi trích lịch; vòng hai không xử lý mới và không gọi lại.
- Điều kiện theo dòng:
  - 140: `assert stats1['total_checked'] >= 1`
  - 141: `assert stats1['new_processed'] == 1`
  - 142: `assert mock_extract.called`
  - 147: `assert len(records) == 1`
  - 148: `assert records[0].subject == '[mẫu 1]'`
  - 149: `assert records[0].status == 'processed'`
  - 157: `assert stats2['new_processed'] == 0`
  - 158: `assert not mock_extract2.called`
### T11 — `backend/tests/test_feedback.py`

- Fixture `clean_test_feedback` (16–22): Khởi tạo DB, xóa phản hồi trước mỗi hàm. Tự áp dụng.
- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 12.

#### T11-01 — Lưu token kín
- Mã nguồn: `backend/tests/test_feedback.py:25–53` · `test_secure_token_store`.
- Dựng: S0 + `tmp_path`, `clean_test_feedback`; Tạo kho tạm; ghi, đọc lại rồi xóa token mẫu.
- Kỳ vọng: Tệp mã hóa không chứa access token thô; khôi phục hai trường; sau xóa không tìm thấy.
- Điều kiện theo dòng:
  - 35: `assert saved_path.exists()`
  - 36: `assert saved_path.suffix == '[mẫu 1]'`
  - 40: `assert '[mẫu 2]' not in raw_content`
  - 44: `assert isinstance(loaded, dict)`
  - 45: `assert loaded['access_token'] == '[mẫu 2]'`
  - 46: `assert loaded['refresh_token'] == '[mẫu 3]'`
  - 49: `assert store.has_token('test_provider') is True`
  - 51: `assert deleted is True`
  - 52: `assert store.has_token('test_provider') is False`
  - 53: `assert store.load_token('test_provider') is None`

#### T11-02 — Thống kê phản hồi
- Mã nguồn: `backend/tests/test_feedback.py:56–104` · `test_feedback_api_submit_and_stats`.
- Dựng: S0 + `clean_test_feedback`; Gửi hai phản hồi khác agent/điểm rồi đọc, lọc và thống kê.
- Kỳ vọng: Có hai mục, bộ lọc còn một; một sửa, một tích cực, một tiêu cực, mỗi agent một.
- Điều kiện theo dòng:
  - 68: `assert res1.status_code == 200`
  - 70: `assert data1['success'] is True`
  - 71: `assert data1['agent_type'] == 'solution'`
  - 82: `assert res2.status_code == 200`
  - 86: `assert list_res.status_code == 200`
  - 88: `assert len(feedbacks) == 2`
  - 92: `assert filtered_res.status_code == 200`
  - 93: `assert len(filtered_res.json()) == 1`
  - 97: `assert stats_res.status_code == 200`
  - 99: `assert stats['total_feedback'] == 2`
  - 100: `assert stats['with_corrections_count'] == 1`
  - 101: `assert stats['positive_count'] == 1`
  - 102: `assert stats['negative_count'] == 1`
  - 103: `assert stats['by_agent']['solution'] == 1`
  - 104: `assert stats['by_agent']['summary'] == 1`

#### T11-03 — Xuất dữ liệu ưu tiên
- Mã nguồn: `backend/tests/test_feedback.py:107–154` · `test_export_dpo_and_grpo_datasets`.
- Dựng: S0 + `tmp_path`, `clean_test_feedback`; Ghi phản hồi mẫu; xuất DPO và GRPO vào thư mục tạm.
- Kỳ vọng: Đúng một cặp DPO chosen/rejected; hai dòng GRPO, mẫu có hai đáp án gồm bản sửa thưởng 1.
- Điều kiện theo dòng:
  - 134: `assert count_dpo == 1`
  - 135: `assert dpo_file.exists()`
  - 138: `assert len(dpo_lines) == 1`
  - 140: `assert dpo_sample['prompt'] == '[mẫu 1]'`
  - 141: `assert 'leak' in dpo_sample['chosen']`
  - 142: `assert '[mẫu 2]' in dpo_sample['rejected']`
  - 147: `assert count_grpo == 2`
  - 148: `assert grpo_file.exists()`
  - 151: `assert len(grpo_lines) == 2`
  - 153: `assert len(grpo_sample['responses']) == 2`
  - 154: `assert any((r['reward'] == 1.0 and r['source'] == 'human_corrected' for r in grpo_sample['responses']))`
### T12 — `backend/tests/test_gmail_inbox_preview.py`

- Hàm dựng/tra `gmail_mock` (7–11): Thay transport thực thi Gmail bằng API giả cho messages.

#### T12-01 — Giới hạn xem trước plain
- Mã nguồn: `backend/tests/test_gmail_inbox_preview.py:14–32` · `test_inline_plain_preview_is_bounded_without_attachments`.
- Dựng: S0 + `monkeypatch`; Giả metadata và nội dung inline dài; theo dõi trường truy vấn. Hàm hỗ trợ: gmail_mock.
- Kỳ vọng: Cắt ở 12.000 ký tự, giữ nhãn; chỉ lần sau lấy dữ liệu thân, không đọc tệp.
- Điều kiện theo dòng:
  - 28: `assert body == '[mẫu 1]' * 12000 and truncated and (labels == {'INBOX'})`
  - 30: `assert '[mẫu 2]' not in fields[0] and '[mẫu 3]' in fields[0]`
  - 31: `assert '[mẫu 2]' in fields[1]`
  - 32: `messages.attachments.assert_not_called()`

#### T12-02 — Lùi về snippet an toàn
- Mã nguồn: `backend/tests/test_gmail_inbox_preview.py:35–51` · `test_attachments_or_oversized_parts_fall_back_to_safe_plain_snippet`.
- Dựng: S0 + `monkeypatch`; Giả phần MIME có tệp hoặc quá lớn. Hàm hỗ trợ: gmail_mock.
- Kỳ vọng: Trả snippet plain đã giải mã, cờ rút gọn và nhãn; chỉ hỏi metadata một lần, không tải tệp.
- Điều kiện theo dòng:
  - 48: `assert service.inbox_preview(profile, 'msg') == ('[mẫu 1]', True, frozenset({'[mẫu 2]'}))`
  - 49: `messages.get.assert_called_once()`
  - 50: `assert '[mẫu 3]' not in messages.get.call_args.kwargs['fields']`
  - 51: `messages.attachments.assert_not_called()`

#### T12-03 — Giới hạn trường cấp cho AI
- Mã nguồn: `backend/tests/test_gmail_inbox_preview.py:54–59` · `test_snippet_fetch_used_for_ai_has_no_body_or_attachment_fields`.
- Dựng: S0 + `monkeypatch`; Gọi lấy snippet qua API Gmail giả. Hàm hỗ trợ: gmail_mock.
- Kỳ vọng: Chỉ yêu cầu snippet, nhãn, historyId; trả đúng bộ giá trị và không gọi attachments.
- Điều kiện theo dòng:
  - 57: `assert service.inbox_message_snippet(profile, 'msg') == ('[mẫu 1]', frozenset({'INBOX'}), '[mẫu 2]')`
  - 58: `assert messages.get.call_args.kwargs['fields'] == '[mẫu 3]'`
  - 59: `messages.attachments.assert_not_called()`
### T13 — `backend/tests/test_gmail_send.py`

- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 15.

#### T13-01 — Gửi MIME qua Gmail
- Mã nguồn: `backend/tests/test_gmail_send.py:18–57` · `test_gmail_send_email_success`.
- Dựng: S0; Giả lệnh send và giải mã lại MIME đã gửi.
- Kỳ vọng: Gọi một lần cho tài khoản hiện tại; đúng To/Cc/Bcc, tiêu đề và nội dung; trả ID, thread và nhãn SENT.
- Điều kiện theo dòng:
  - 39: `assert res['success'] is True`
  - 40: `assert res['provider'] == 'gmail'`
  - 41: `assert res['message_id'] == '[mẫu 1]'`
  - 42: `assert res['thread_id'] == '[mẫu 2]'`
  - 43: `assert 'SENT' in res['label_ids']`
  - 46: `mock_send.assert_called_once()`
  - 48: `assert call_kwargs.get('[mẫu 3]') == 'me'`
  - 53: `assert parsed_msg['To'] == '[mẫu 4]'`
  - 54: `assert parsed_msg['Cc'] == '[mẫu 5]'`
  - 55: `assert parsed_msg['Bcc'] == '[mẫu 6]'`
  - 56: `assert parsed_msg['Subject'] == '[mẫu 7]'`
  - 57: `assert '[mẫu 8]' in parsed_msg.get_payload()`

#### T13-02 — Chặn đầu vào gửi sai
- Mã nguồn: `backend/tests/test_gmail_send.py:60–73` · `test_gmail_send_email_validation`.
- Dựng: S0; Thử thiếu người nhận, địa chỉ sai, tiêu đề xuống dòng.
- Kỳ vọng: Từng lần phát sinh ValueError với thông báo tương ứng.
- Điều kiện theo dòng:
  - 64: `pytest.raises(ValueError, match='[mẫu 1]')`
  - 68: `pytest.raises(ValueError, match='[mẫu 2]')`
  - 72: `pytest.raises(ValueError, match='[mẫu 3]')`

#### T13-03 — Yêu cầu đủ quyền Gmail
- Mã nguồn: `backend/tests/test_gmail_send.py:76–96` · `test_gmail_token_scope_check`.
- Dựng: S0 + `tmp_path`; Tạo token tạm thiếu scope; gọi xác thực và thao tác cần quyền.
- Kỳ vọng: Không coi là đã đăng nhập, thao tác bị PermissionError.
- Điều kiện theo dòng:
  - 93: `assert service.is_authenticated() is False`
  - 95: `pytest.raises(PermissionError, match='[mẫu 1]')`

#### T13-04 — Hợp đồng API gửi thư
- Mã nguồn: `backend/tests/test_gmail_send.py:99–157` · `test_api_send_email_endpoints`.
- Dựng: S0; Giả chưa xác thực, đầu vào sai, gửi thành công và lỗi provider.
- Kỳ vọng: Lần lượt HTTP 401, 400, 200 có ID, 502.
- Điều kiện theo dòng:
  - 110: `assert res.status_code == 401`
  - 111: `assert '[mẫu 1]' in res.json()['detail']`
  - 123: `assert res.status_code == 400`
  - 143: `assert res.status_code == 200`
  - 144: `assert res.json()['message_id'] == '[mẫu 2]'`
  - 157: `assert res.status_code == 502`

#### T13-05 — Trạng thái Gmail qua API
- Mã nguồn: `backend/tests/test_gmail_send.py:160–169` · `test_api_gmail_status`.
- Dựng: S0; Giả xác thực và hồ sơ tài khoản.
- Kỳ vọng: HTTP 200, đúng cờ/địa chỉ mẫu và có hai khóa đường dẫn cấu hình/token.
- Điều kiện theo dòng:
  - 164: `assert res.status_code == 200`
  - 166: `assert data['authenticated'] is True`
  - 167: `assert data['email'] == '[mẫu 1]'`
  - 168: `assert 'credentials_path' in data`
  - 169: `assert 'token_path' in data`
### T14 — `backend/tests/test_inbox_classifier.py`

- Hàm dựng/tra `model` (20–22): Dựng cặp cấu hình provider/mô hình.
- Hàm dựng/tra `reply` (25–27): Dựng quyết định nhãn, độ tin cậy và trích dẫn; cho phép thay từng trường.

#### T14-01 — Căn cứ ngữ nghĩa
- Mã nguồn: `backend/tests/test_inbox_classifier.py:30–39` · `test_semantic_evidence_does_not_need_label_words_and_payload_only_uses_title_snippet_and_label_ids`.
- Dựng: S0 + `monkeypatch`; Giả phản hồi chọn nhãn với trích dẫn; đưa snippet dài. Hàm hỗ trợ: model, reply.
- Kỳ vọng: Chọn đúng nhãn dù không trùng từ; tối đa 256 token; chỉ gửi tiêu đề, snippet cắt 1.000 ký tự, cặp ID/tên nhãn.
- Điều kiện theo dòng:
  - 34: `assert result == '[mẫu 1]'`
  - 36: `assert payload['max_tokens'] == 256`
  - 38–39: `assert data == {'message': {'subject': '[mẫu 2]', 'snippet': (QUOTE + '[mẫu 3]' + 'a' * 2000)[:1000]}, 'labels': [{'id': '[mẫu 1]', 'name': '[mẫu 4]'}, {'id': '[mẫu 5]', 'name': '[mẫu 6]'}]}`

#### T14-02 — Bác căn cứ không hợp lệ
- Mã nguồn: `backend/tests/test_inbox_classifier.py:48–50` · `test_invalid_evidence_cannot_route`.
- Dựng: S0 + `monkeypatch`; Thay đổi từng trường trong quyết định mô hình giả. Hàm hỗ trợ: model, reply.
- Kỳ vọng: Không trả nhãn để định tuyến.
- Biến thể (decorator tại dòng 42–47):
  - T14-02a: nhãn hệ thống.
  - T14-02b: nhãn null.
  - T14-02c: độ tin cậy 0,47.
  - T14-02d: danh sách căn cứ rỗng.
  - T14-02e: trích dẫn không có trong thư.
  - T14-02f: trích từ trường không cho phép.
  - T14-02g: trích dẫn quá ngắn.
  - T14-02h: khóa ngoài hợp đồng.
- Điều kiện theo dòng:
  - 50: `assert classifier.classify(model(), subject='[mẫu 1]', snippet=QUOTE, candidates=LABELS) is None`

#### T14-03 — Chặn chỉ thị trong thư
- Mã nguồn: `backend/tests/test_inbox_classifier.py:53–57` · `test_obvious_prompt_injection_avoids_inference`.
- Dựng: S0 + `monkeypatch`; Đưa tiêu đề cố ra lệnh cho mô hình. Hàm hỗ trợ: model, reply.
- Kỳ vọng: Không chọn nhãn và không gọi suy luận.
- Điều kiện theo dòng:
  - 56: `assert classifier.classify(model(), subject='[mẫu 1]', snippet=QUOTE, candidates=LABELS) is None`
  - 57: `request.assert_not_called()`

#### T14-04 — Chỉ dùng mô hình local đã chọn
- Mã nguồn: `backend/tests/test_inbox_classifier.py:60–70` · `test_only_current_local_selected_model_is_used_and_cloud_tags_rejected`.
- Dựng: S0 + `monkeypatch`; Giả bộ chọn lần lượt trả remote, tag cloud, mô hình local. Hàm hỗ trợ: model.
- Kỳ vọng: Hai trường hợp đầu bị loại; chỉ mô hình local được dùng; kiểm tra resolve và rollback.
- Điều kiện theo dòng:
  - 64: `assert classifier.selected_local_model(session) is None`
  - 65: `resolve.assert_called_once_with(session)`
  - 66: `session.rollback.assert_called_once()`
  - 68: `assert classifier.selected_local_model(session) is None`
  - 70: `assert classifier.selected_local_model(session) == resolve.return_value`

#### T14-05 — Nhận diện Ollama Docker mặc định
- Mã nguồn: `backend/tests/test_inbox_classifier.py:73–96` · `test_docker_default_is_eligible_without_changing_runtime_or_inferring_custom_identity`.
- Dựng: S0 + `monkeypatch`; SQLite với cấu hình môi trường, sau đó thêm provider riêng và đổi URL. Hàm hỗ trợ: model.
- Kỳ vọng: Dùng được mặc định mà không đổi cờ runtime; không suy diễn danh tính từ URL hoặc dùng fallback.
- Điều kiện theo dòng:
  - 80: `assert not provider.is_local_runtime`
  - 81: `assert provider.protocol == '[mẫu 1]' and selected.id == '[mẫu 2]'`
  - 90: `assert classifier.selected_local_model(db) is None`
  - 96: `assert classifier.selected_local_model(db) is None`

#### T14-06 — Kiểm tra manifest Ollama
- Mã nguồn: `backend/tests/test_inbox_classifier.py:99–109` · `test_local_ollama_manifest_is_checked_without_sending_message_data_to_remote_proxy`.
- Dựng: S0 + `monkeypatch`; Giả lần lượt manifest chuyển tiếp từ xa và manifest blob local. Hàm hỗ trợ: model, reply.
- Kỳ vọng: Remote chỉ nhận truy vấn manifest; local mới nhận tiếp yêu cầu chat và trả nhãn.
- Điều kiện theo dòng:
  - 103: `assert classifier.classify(selection, subject='[mẫu 1]', snippet=QUOTE, candidates=LABELS) is None`
  - 104: `assert request.call_args.args[-2:] == ('[mẫu 2]', {'model': 'local'})`
  - 108: `assert classifier.classify(selection, subject='[mẫu 1]', snippet=QUOTE, candidates=LABELS) == '[mẫu 3]'`
  - 109: `assert [call.args[-2] for call in request.call_args_list] == ['[mẫu 2]', '[mẫu 4]']`

#### T14-07 — Giới hạn DNS của bộ phân loại
- Mã nguồn: `backend/tests/test_inbox_classifier.py:112–125` · `test_public_or_mixed_dns_cannot_receive_classification_request`.
- Dựng: S0 + `monkeypatch`; Thử IP công cộng, DNS hỗn hợp rồi DNS chỉ trả IP riêng.
- Kỳ vọng: Hai trường hợp đầu ném ValueError; trường hợp riêng ghim IP, giữ Host và chỉ phân giải một lần.
- Điều kiện theo dòng:
  - 113: `pytest.raises(ValueError)`
  - 118: `pytest.raises(ValueError)`
  - 122–124: `assert classifier._pin('[mẫu 1]') == ('[mẫu 2]', '[mẫu 3]', '[mẫu 4]')`
  - 125: `patched.assert_called_once()`

#### T14-08 — Hết giờ không đổi mô hình
- Mã nguồn: `backend/tests/test_inbox_classifier.py:128–132` · `test_local_timeout_does_not_try_a_fallback`.
- Dựng: S0 + `monkeypatch`; Giả yêu cầu local bị ReadTimeout. Hàm hỗ trợ: model.
- Kỳ vọng: Không chọn nhãn; đúng một lần yêu cầu.
- Điều kiện theo dòng:
  - 131: `assert classifier.classify(model(), subject='[mẫu 1]', snippet=QUOTE, candidates=LABELS) is None`
  - 132: `request.assert_called_once()`
### T15 — `backend/tests/test_inbox_project_integration.py`

- Hàm dựng/tra `project_config` (18–20): Tạo cặp ID/tên nhãn dự án mới bằng UUID.
- Hàm dựng/tra `create_project` (49–54): Ghi dự án kèm mốc yêu cầu sync vào DB.

#### T15-01 — Giữ quy tắc khi cập nhật
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:23–37` · `test_rule_settings_survive_old_client_edit_and_can_clear`.
- Dựng: S0; Tạo dự án với miền/tiêu đề cần chuẩn hóa; client cũ sửa rồi xóa rõ ràng. Hàm hỗ trợ: project_config.
- Kỳ vọng: Chuẩn hóa IDNA và văn bản; bỏ qua trường thì giữ quy tắc, gửi mảng rỗng mới xóa.
- Điều kiện theo dòng:
  - 29: `assert response.status_code == 201, response.text`
  - 32: `assert rules == [{'sender_email': None, 'sender_domain': '[mẫu 1]'.encode('idna').decode(), 'subject_contains': '[mẫu 2]'}]`
  - 35: `assert legacy_edit.status_code == 200 and legacy_edit.json()['config']['inbox_rules'] == rules`
  - 37: `assert clear.status_code == 200 and clear.json()['config']['inbox_rules'] == []`

#### T15-02 — Từ chối điều kiện thư sai
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:44–46` · `test_invalid_inbox_rules_rejected`.
- Dựng: S0; Đưa điều kiện không hợp lệ vào schema.
- Kỳ vọng: Phát sinh ValueError khi kiểm tra điều kiện.
- Biến thể (decorator tại dòng 40–43):
  - T15-02a: quy tắc trống.
  - T15-02b: tiêu đề chỉ có khoảng trắng.
  - T15-02c: miền có wildcard.
  - T15-02d: đồng thời đặt địa chỉ và miền.
- Điều kiện theo dòng:
  - 45: `pytest.raises(ValueError)`

#### T15-03 — Nâng cấp schema inbox
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:57–82` · `test_inbox_migration_preserves_existing_rows_and_can_repeat`.
- Dựng: S0 + `monkeypatch`; Bỏ bốn cột từ SQLite đã có dữ liệu, khởi tạo lại hai lần. Hàm hỗ trợ: create_project.
- Kỳ vọng: Giữ nhãn và checkpoint; cột mới có giá trị mặc định, thông báo cũ còn tồn tại.
- Điều kiện theo dòng:
  - 78: `assert row.mail_label_id == label_id`
  - 79: `assert (row.inbox_rules_json, row.inbox_sync_requested_at) == ('[mẫu 1]', None)`
  - 81: `assert (mailbox.enabled, mailbox.history_id, mailbox.ai_classification_enabled) == (True, '[mẫu 2]', False)`
  - 82: `assert db.query(InboxNotificationRecord).filter_by(message_id='mail').one().target_label_name is None`

#### T15-04 — Duy trì nhập theo nhãn
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:85–97` · `test_legacy_inbox_scan_is_disabled_but_label_import_continues`.
- Dựng: S0 + `monkeypatch`; Bật định tuyến inbox; giả Gmail khi đồng bộ dự án. Hàm hỗ trợ: create_project.
- Kỳ vọng: Chỉ lấy trang của nhãn dự án; không thêm nhãn vào thư.
- Điều kiện theo dòng:
  - 96: `assert [call.kwargs['label_id'] for call in gmail.fetch_email_page.call_args_list] == [label_id]`
  - 97: `gmail.add_label_to_message.assert_not_called()`

#### T15-05 — Đánh thức đồng bộ sớm
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:100–109` · `test_inbox_wakeup_reaches_sync_before_normal_interval`.
- Dựng: S0 + `monkeypatch`; Đặt lần thử mới nhất trùng mốc yêu cầu; giả start job. Hàm hỗ trợ: create_project.
- Kỳ vọng: Kết quả có dự án và đã gọi tạo job cho đúng ID.
- Điều kiện theo dòng:
  - 108: `assert any((job['project_id'] == project_id for job in result['projects']))`
  - 109: `email_poller.start_job.assert_any_call(project_id)`

#### T15-06 — Không xóa tín hiệu mới
- Mã nguồn: `backend/tests/test_inbox_project_integration.py:112–132` · `test_wakeup_during_sync_is_not_cleared_by_older_attempt`.
- Dựng: S0 + `monkeypatch`; Phát tín hiệu trong khi sync; giả lần lượt lỗi lưu và lỗi phân tích. Hàm hỗ trợ: create_project.
- Kỳ vọng: Giữ mốc mới sau chạy cũ và sau lỗi lưu; xóa mốc sau lỗi ở bước phân tích.
- Điều kiện theo dòng:
  - 126: `assert db.get(ProjectRecord, project_id).inbox_sync_requested_at == changed`
  - 129: `assert db.get(ProjectRecord, project_id).inbox_sync_requested_at == changed`
  - 132: `assert db.get(ProjectRecord, project_id).inbox_sync_requested_at is None`
### T16 — `backend/tests/test_inbox_routing.py`

- Hàm dựng/tra `http_error` (24–25): Dựng lỗi HTTP Gmail theo mã.
- Hàm dựng/tra `history_page` (28–30): Dựng trang history với danh sách ID, checkpoint và token trang kế.
- Fixture `store` (34–38): Tạo engine SQLite trong tmp_path, tạo schema, cấp sessionmaker và dispose sau ca.
- Fixture `mailbox` (42–63): Thay gmail_service bằng mock có hồ sơ, trang history, danh mục, kho metadata và hàm mô phỏng thay nhãn trong bộ nhớ.
- Hàm dựng/tra `project` (66–73): Tạo dự án có nhãn, quy tắc hoặc thành viên theo đối số.
- Hàm dựng/tra `metadata` (76–77): Dựng metadata thư với tuổi, nhãn, tiêu đề và người gửi.
- Hàm dựng/tra `notifications` (80–81): Tra các thông báo trong DB theo ID thư.
- Hàm dựng/tra `new_history` (84–86): Đổi hồ sơ và trang lịch sử của Gmail giả.

#### T16-01 — Không quét khi chưa sẵn sàng
- Mã nguồn: `backend/tests/test_inbox_routing.py:89–103` · `test_disabled_unverified_and_first_enable_have_no_mailbox_scan`.
- Dựng: S0 + `store`, `mailbox`; Thử trạng thái tắt, lần bật đầu, rồi mất quyền Gmail.
- Kỳ vọng: Khi bật chỉ ghi checkpoint; không quét hộp thư hay sửa nhãn khi chưa xác minh.
- Điều kiện theo dòng:
  - 92: `assert not inbox.inbox_routing_enabled(db)`
  - 93: `assert inbox.poll_inbox(db) is None`
  - 94: `mock.get_inbox_profile.assert_not_called()`
  - 95: `assert inbox.set_inbox_settings(db, True)['enabled']`
  - 96: `mock.inbox_history_page.assert_not_called()`
  - 97: `mock.inbox_messages_page.assert_not_called()`
  - 98: `assert db.get(InboxMailboxRecord, inbox.account_key(profile)).history_id == '[mẫu 1]'`
  - 100: `assert not inbox.inbox_routing_enabled(db)`
  - 101: `assert inbox.poll_inbox(db) is None`
  - 102: `mock.inbox_history_page.assert_not_called()`
  - 103: `mock.route_inbox_message.assert_not_called()`

#### T16-02 — Ưu tiên quy tắc định tuyến
- Mã nguồn: `backend/tests/test_inbox_routing.py:106–147` · `test_history_rules_precedence_fallback_and_current_label_protection`.
- Dựng: S0 + `store`, `mailbox`; Hai dự án, hai trang lịch sử, thành viên chung, thư đã gắn nhãn và thư bị loại. Hàm hỗ trợ: history_page, project, metadata, notifications.
- Kỳ vọng: Chỉ ba lần ghi cho bảy thông báo; xung đột cần duyệt, giữ nhãn thủ công, cập nhật checkpoint và yêu cầu sync.
- Điều kiện theo dòng:
  - 136–140: `assert {k: (v.status, v.project_id) for k, v in rows.items()} == {'explicit': ('routed', alpha), 'fallback': ('routed', beta), 'other_rule': ('routed', alpha), 'conflict': ('needs_review', None), 'shared': ('needs_review', None), 'manual': ('labeled', beta), 'subdomain': ('needs_review', None)}`
  - 141: `assert messages['explicit'].label_ids == {'[mẫu 1]', 'UNREAD', 'STARRED'}`
  - 142: `assert messages['manual'].label_ids == {'INBOX', '[mẫu 2]', 'UNREAD'}`
  - 143: `assert all((db.get(ProjectRecord, id).inbox_sync_requested_at for id in (alpha, beta)))`
  - 144: `assert db.get(InboxMailboxRecord, inbox.account_key(profile)).history_id == '[mẫu 3]'`
  - 146: `assert mock.route_inbox_message.call_count == 3`
  - 147: `assert len(notifications(db)) == 7`

#### T16-03 — Đối soát sau mất phản hồi
- Mã nguồn: `backend/tests/test_inbox_routing.py:150–174` · `test_ambiguous_write_reconciles_after_restart_without_replay`.
- Dựng: S0 + `store`, `mailbox`; Giả Gmail đã áp nhãn rồi timeout; mở phiên DB mới. Hàm hỗ trợ: project, metadata, notifications, new_history.
- Kỳ vọng: Từ chưa rõ thành đã định tuyến; đánh thức sync sau xác nhận và không ghi Gmail lần hai.
- Điều kiện theo dòng:
  - 161: `assert (item.status, item.stage, item.target_label_id) == ('uncertain', 'applying', '[mẫu 1]')`
  - 162: `assert check.get(ProjectRecord, destination).inbox_sync_requested_at is None`
  - 169: `assert notifications(db)['applied'].status == 'uncertain'`
  - 172: `assert notifications(restarted)['applied'].status == 'routed'`
  - 173: `assert restarted.get(ProjectRecord, destination).inbox_sync_requested_at is not None`
  - 174: `mock.route_inbox_message.assert_called_once()`

#### T16-04 — Thử lại do người dùng
- Mã nguồn: `backend/tests/test_inbox_routing.py:177–201` · `test_unapplied_and_rejected_routes_remain_inbox_for_explicit_retry`.
- Dựng: S0 + `store`, `mailbox`; Giả timeout và HTTP 403, quét lại; sau đó người dùng gắn nhãn hoặc thử lại. Hàm hỗ trợ: http_error, project, metadata, notifications, new_history.
- Kỳ vọng: Giữ INBOX, không lặp ghi tự động; tôn trọng nhãn người dùng, chỉ thử lại thư bị từ chối khi có yêu cầu.
- Điều kiện theo dòng:
  - 191: `assert rows['unknown'].status == 'uncertain' and rows['unknown'].stage == 'review'`
  - 192: `assert rows['rejected'].status == 'needs_review'`
  - 193: `assert mock.route_inbox_message.call_count == 2`
  - 194: `assert all(('INBOX' in messages[id].label_ids for id in rows))`
  - 197: `assert inbox.route_notification(db, rows['unknown'].id, alpha)[0].project_id == 'beta'`
  - 198: `assert mock.route_inbox_message.call_count == 2`
  - 200: `assert inbox.route_notification(db, rows['rejected'].id, alpha)[0].status == 'routed'`
  - 201: `assert mock.route_inbox_message.call_count == 3`

#### T16-05 — Phục hồi lịch sử hết hạn
- Mã nguồn: `backend/tests/test_inbox_routing.py:204–227` · `test_expired_history_recovers_newer_inbox_with_overlap_and_dedupe`.
- Dựng: S0 + `store`, `mailbox`; Giả history trả 404; quét trang trùng ID có thư quá cũ. Hàm hỗ trợ: http_error, metadata, notifications, new_history.
- Kỳ vọng: Chỉ lấy thư mới và vùng chồng lấn, cảnh báo 48 giờ, cập nhật checkpoint; quét lại không thêm bản sao.
- Điều kiện theo dòng:
  - 221: `assert set(notifications(db)) == {'new', 'overlap'}`
  - 222: `assert mailbox_row.history_id == '[mẫu 1]'`
  - 223: `assert '[mẫu 2]' in inbox.get_inbox_settings(db)['warning']`
  - 227: `assert len(notifications(db)) == 2`

#### T16-06 — Lỗi danh mục và nhãn thay đổi
- Mã nguồn: `backend/tests/test_inbox_routing.py:230–255` · `test_catalog_failure_leaves_pending_and_changed_label_or_message_never_modified`.
- Dựng: S0 + `store`, `mailbox`; Giả lỗi danh mục, sau đó thay đổi nhãn đích hoặc nhãn thư. Hàm hỗ trợ: http_error, project, metadata, notifications, new_history.
- Kỳ vọng: Ghi pending và tiến checkpoint; sau đối chiếu chuyển cần duyệt hoặc giữ nhãn hiện hữu, không gọi sửa thư.
- Điều kiện theo dòng:
  - 240: `assert notifications(db)['pending'].status == 'pending'`
  - 241: `assert db.get(InboxMailboxRecord, inbox.account_key(profile)).history_id == '[mẫu 1]'`
  - 246: `assert notifications(db)['pending'].status == 'needs_review'`
  - 247: `mock.route_inbox_message.assert_not_called()`
  - 253: `assert notifications(db)['changed'].status == 'labeled'`
  - 254: `assert notifications(db)['changed'].project_id == 'beta'`
  - 255: `mock.route_inbox_message.assert_not_called()`

#### T16-07 — Không tiến khi lặp trang
- Mã nguồn: `backend/tests/test_inbox_routing.py:258–266` · `test_repeated_history_token_does_not_advance_checkpoint`.
- Dựng: S0 + `store`, `mailbox`; Giả Gmail trả lặp page token. Hàm hỗ trợ: history_page.
- Kỳ vọng: Chỉ lấy hai trang; giữ nguyên checkpoint.
- Điều kiện theo dòng:
  - 265: `assert mock.inbox_history_page.call_count == 2`
  - 266: `assert db.get(InboxMailboxRecord, inbox.account_key(profile)).history_id == '[mẫu 1]'`

#### T16-08 — Cô lập thông báo theo tài khoản
- Mã nguồn: `backend/tests/test_inbox_routing.py:269–314` · `test_api_paginates_and_scopes_read_and_route_to_rotated_gmail`.
- Dựng: S0 + `store`, `mailbox`; Gọi API phân trang, đánh dấu đã đọc rồi xoay tài khoản Gmail. Hàm hỗ trợ: project, metadata, new_history.
- Kỳ vọng: Đúng thứ tự và số chưa đọc; yêu cầu mâu thuẫn bị 422; tài khoản mới không thấy/sửa thông báo cũ.
- Điều kiện theo dòng:
  - 282–284: `assert client.get(f'{base}[mẫu 1]').json() == {'enabled': False, 'ai_classification_enabled': False, 'connected': True, 'warning': None}`
  - 286: `assert settings['enabled'] and settings['warning']`
  - 293: `assert [n['message_id'] for n in latest['items']] == ['third', 'second']`
  - 294: `assert latest['unseen_count'] == 3 and latest['account_key'] != profile.email`
  - 295: `assert '[mẫu 2]' in latest['items'][0]['gmail_url']`
  - 298: `assert older[0]['message_id'] == 'first'`
  - 299: `assert client.get(endpoint, params={'after_id': first_id, 'limit': 1}).json()['items'][0]['message_id'] == 'second'`
  - 300: `assert client.post(f'{endpoint}[mẫu 3]', json={'ids': [first_id]}).json() == {'unseen_count': 2}`
  - 301: `assert client.post(f'{endpoint}[mẫu 3]', json={'all': True, 'ids': [first_id]}).status_code == 422`
  - 303: `assert not inbox.inbox_routing_enabled(db)`
  - 305: `assert other['account_key'] != latest['account_key'] and other['items'] == []`
  - 306: `assert client.post(f'{endpoint}[mẫu 3]', json={'all': True}).json() == {'unseen_count': 0}`
  - 307: `assert client.post(f'{endpoint}[mẫu 4]{first_id}[mẫu 5]', json={'project_id': alpha}).status_code == 404`
  - 308: `mock.route_inbox_message.assert_not_called()`
  - 310: `assert client.get(endpoint).json()['unseen_count'] == 2`
  - 312: `assert routed.status_code == 200 and routed.json()['status'] == 'routed'`
  - 313: `assert client.put(f'{base}[mẫu 1]', json={'enabled': False}).json()['enabled'] is False`
  - 314: `assert client.get(endpoint).json()['latest_id'] == latest['latest_id']`

#### T16-09 — Mở đúng hộp thư Gmail
- Mã nguồn: `backend/tests/test_inbox_routing.py:317–368` · `test_gmail_link_preserves_mailbox_uses_exact_search_and_has_safe_fallbacks`.
- Dựng: S0 + `store`, `mailbox`; Giả RFC Message-ID có/thiếu, lỗi 404 và đổi tài khoản trước/sau tra. Hàm hỗ trợ: http_error, metadata, notifications, new_history.
- Kỳ vọng: Trả 303 không cache; tìm chính xác hoặc về hộp thư an toàn; không đổi nhãn hay đánh dấu đã xem.
- Điều kiện theo dòng:
  - 339: `assert response.status_code == 303 and response.headers['[mẫu 1]'] == '[mẫu 2]'`
  - 341: `assert (url.scheme, url.netloc, url.path) == ('https', '[mẫu 3]', '[mẫu 4]')`
  - 342: `assert parse_qs(url.query) == {'authuser': [profile.email]}`
  - 343: `assert unquote(url.fragment) == '[mẫu 5]'`
  - 344: `assert '[mẫu 6]' not in response.headers['location']`
  - 345: `mock.inbox_message_rfc_id.assert_called_once_with(replace(profile, history_id='[mẫu 7]'), '[mẫu 6]')`
  - 352: `assert fallback == '[mẫu 8]'`
  - 357: `assert client.get(endpoint, follow_redirects=False).headers['location'] == '[mẫu 9]'`
  - 358: `mock.inbox_message_rfc_id.assert_not_called()`
  - 366: `assert client.get(endpoint, follow_redirects=False).headers['location'] == '[mẫu 9]'`
  - 367: `mock.route_inbox_message.assert_not_called()`
  - 368: `assert notifications(db)['[mẫu 6]'].seen_at is None`

#### T16-10 — Chỉ đọc metadata Message-ID
- Mã nguồn: `backend/tests/test_inbox_routing.py:377–385` · `test_gmail_link_reads_only_valid_message_id_metadata`.
- Dựng: S0 + `monkeypatch`; Giả danh sách header từ Gmail.
- Kỳ vọng: Chỉ gọi một lần đúng trường Message-ID; kết quả theo tính hợp lệ của header.
- Biến thể (decorator tại dòng 371–376):
  - T16-10a: một header hợp lệ → ID đã chuẩn hóa.
  - T16-10b: thiếu header → None.
  - T16-10c: header có phần dư → None.
  - T16-10d: nhiều header → None.
- Điều kiện theo dòng:
  - 384: `assert service.inbox_message_rfc_id(profile, '[mẫu 1]') == expected`
  - 385: `service_request.assert_called_once_with(userId='me', id='[mẫu 1]', format='metadata', metadataHeaders=['Message-ID'], fields='[mẫu 2]')`

#### T16-11 — Ghim hồ sơ và cập nhật nhãn
- Mã nguồn: `backend/tests/test_inbox_routing.py:388–421` · `test_gmail_helpers_cache_verified_profile_pin_token_and_use_atomic_metadata_calls`.
- Dựng: S0 + `monkeypatch`, `tmp_path`; Giả hai Gmail client và đổi token tạm khi đang sử dụng.
- Kỳ vọng: Cache hồ sơ; chỉ đọc From/Subject; thêm nhãn/bỏ INBOX bằng một lần ghi không retry; token đổi làm mất hiệu lực hồ sơ cũ.
- Điều kiện theo dòng:
  - 399: `assert service.get_inbox_profile() == profile`
  - 400: `users.getProfile.assert_called_once()`
  - 407: `assert service.inbox_message_metadata(profile, 'aa').sender_email == '[mẫu 1]'`
  - 408: `assert msg.get.call_args.kwargs['format'] == 'metadata'`
  - 409: `assert msg.get.call_args.kwargs['[mẫu 2]'] == ['From', 'Subject']`
  - 411: `assert service.route_inbox_message(profile, 'aa', '[mẫu 3]') == {'[mẫu 3]', 'UNREAD'}`
  - 412: `assert msg.modify.call_args.kwargs['body'] == {'[mẫu 4]': ['[mẫu 3]'], '[mẫu 5]': ['INBOX']}`
  - 413: `msg.modify.return_value.execute.assert_called_once_with(num_retries=0)`
  - 416: `pytest.raises(gmail.GmailInboxConnectionChanged)`
  - 418: `msg.modify.assert_called_once()`
  - 420: `assert service.get_inbox_profile().email == '[mẫu 6]'`
  - 421: `assert build.call_count == 2`

#### T16-12 — Cài đặt từng phần và định tuyến tay
- Mã nguồn: `backend/tests/test_inbox_routing.py:424–486` · `test_label_catalog_manual_route_preview_and_partial_settings_contract`.
- Dựng: S0 + `store`, `mailbox`; API với nhãn dự án/nhãn riêng, thử sửa cờ, xem trước và định tuyến lặp. Hàm hỗ trợ: http_error, project, metadata, notifications, new_history.
- Kỳ vọng: Giữ cờ không sửa; từ chối payload rỗng; lọc nhãn hệ thống, preview không cache; chỉ ghi một lần và không đọc chéo tài khoản.
- Điều kiện theo dòng:
  - 439–441: `assert client.put(f'{base}[mẫu 1]', json={'ai_classification_enabled': True}).json() == {'enabled': False, 'ai_classification_enabled': True, 'connected': True, 'warning': None}`
  - 442: `assert client.put(f'{base}[mẫu 1]', json={'enabled': True}).json()['ai_classification_enabled'] is True`
  - 444: `assert toggled['enabled'] is True and toggled['ai_classification_enabled'] is False`
  - 445: `assert client.put(f'{base}[mẫu 1]', json={}).status_code == 422`
  - 446: `assert client.put(f'{base}[mẫu 1]', json={'enabled': None}).status_code == 422`
  - 448: `assert catalog['[mẫu 2]'] == {'id': '[mẫu 2]', 'name': '[mẫu 3]', 'project_id': alpha, 'project_title': '[mẫu 3]'}`
  - 449–450: `assert catalog['[mẫu 4]'] == {'id': '[mẫu 4]', 'name': '[mẫu 5]', 'project_id': None, 'project_title': None}`
  - 451: `assert 'INBOX' not in catalog`
  - 456: `mock.route_inbox_message.assert_not_called()`
  - 457: `mock.inbox_preview.assert_not_called()`
  - 458: `mock.inbox_message_snippet.assert_not_called()`
  - 460: `assert rows['protected'].status == 'labeled' and rows['protected'].target_label_id == '[mẫu 4]'`
  - 461: `assert rows['multiple'].status == 'needs_review'`
  - 462: `assert db.get(ProjectRecord, alpha).inbox_sync_requested_at is None`
  - 466: `assert preview.headers['Cache-Control'] == '[mẫu 6]'`
  - 467–469: `assert preview.json() == {'body': '[mẫu 7]', 'truncated': True, 'labels': [{'id': '[mẫu 2]', 'name': '[mẫu 3]'}, {'id': '[mẫu 8]', 'name': '[mẫu 9]'}, {'id': 'INBOX', 'name': 'INBOX'}]}`
  - 470: `assert client.post(f'{notification}[mẫu 10]', json={'label_id': '[mẫu 4]', 'project_id': alpha}).status_code == 422`
  - 471: `assert client.post(f'{notification}[mẫu 10]', json={'label_id': 'INBOX'}).status_code == 404`
  - 473–475: `assert (result['status'], result['label_id'], result['label_name'], result['project_id']) == ('routed', '[mẫu 4]', '[mẫu 5]', None)`
  - 476: `assert messages['multiple'].label_ids == {'[mẫu 2]', '[mẫu 8]', '[mẫu 4]', 'STARRED'}`
  - 477: `assert client.post(f'{notification}[mẫu 10]', json={'label_id': '[mẫu 4]'}).status_code == 200`
  - 478: `mock.route_inbox_message.assert_called_once()`
  - 481: `assert missing.status_code == 404 and missing.headers['Cache-Control'] == '[mẫu 6]'`
  - 484: `assert client.get(f'{notification}[mẫu 11]').status_code == 404`
  - 485: `mock.inbox_preview.assert_not_called()`
  - 486: `assert client.get(f'{base}[mẫu 1]').json()['ai_classification_enabled'] is False`

#### T16-13 — AI không khóa hàng đợi
- Mã nguồn: `backend/tests/test_inbox_routing.py:489–536` · `test_queued_ai_does_not_block_discovery_or_manual_override`.
- Dựng: S0 + `store`, `mailbox`, `monkeypatch`; Chặn suy luận trên luồng riêng, đồng thời nhận thư mới và gắn nhãn tay. Hàm hỗ trợ: metadata, notifications, new_history.
- Kỳ vọng: Không giữ giao dịch trong suy luận; nhãn tay thắng, thư mới dùng nhãn AI; chỉ hai lần ghi Gmail.
- Điều kiện theo dòng:
  - 512: `assert (row.status, row.stage) == ('pending', 'ai_pending')`
  - 515: `mock.inbox_message_snippet.assert_not_called()`
  - 518: `assert entered.wait(3)`
  - 522: `assert notifications(db)['new'].status == 'pending'`
  - 524: `assert item.target_label_id == '[mẫu 1]'`
  - 525: `mock.route_inbox_message.assert_called_once()`
  - 529: `assert lock_checks == [True]`
  - 530: `assert notifications(db)['old'].target_label_id == '[mẫu 1]'`
  - 531: `mock.route_inbox_message.assert_called_once()`
  - 533: `assert notifications(db)['new'].target_label_id == '[mẫu 2]'`
  - 536: `assert mock.route_inbox_message.call_count == 2`

#### T16-14 — Kiểm tra lại sau suy luận
- Mã nguồn: `backend/tests/test_inbox_routing.py:540–576` · `test_inference_rechecks_mailbox_gmail_labels_and_deterministic_state`.
- Dựng: S0 + `store`, `mailbox`, `monkeypatch`; Thay đổi trạng thái trong lúc bộ phân loại giả đang chạy. Hàm hỗ trợ: project, metadata, notifications, new_history.
- Kỳ vọng: Đọc snippet một lần, không ghi nhãn từ kết quả đã cũ; trạng thái phụ thuộc thay đổi.
- Biến thể (decorator tại dòng 539):
  - T16-14a: nhãn Gmail đổi → labeled.
  - T16-14b: lịch sử đổi → needs_review.
  - T16-14c: tắt AI → needs_review.
  - T16-14d: xuất hiện quy tắc → needs_review.
  - T16-14e: tài khoản đổi → pending.
- Điều kiện theo dòng:
  - 548: `assert notifications(db)['changed'].stage == 'ai_pending'`
  - 572: `mock.inbox_message_snippet.assert_called_once()`
  - 573: `mock.route_inbox_message.assert_not_called()`
  - 576: `assert notifications(db)['changed'].status == expected[change]`
### T17 — `backend/tests/test_pagination_and_views.py`

- Fixture `client` (11–12): TestClient cho FastAPI app.
- Fixture `clean_records` (16–25): Xóa bản ghi lịch, email, phản hồi và phương án; commit rồi đóng session. Tự áp dụng.

#### T17-01 — Trang sự kiện lịch
- Mã nguồn: `backend/tests/test_pagination_and_views.py:28–67` · `test_calendar_pagination`.
- Dựng: S0 + `client`, `clean_records`; Nạp năm sự kiện, đọc trang đầu/cuối với cỡ hai và danh sách cũ.
- Kỳ vọng: Ba trang, trang cuối một sự kiện; đúng thứ tự, API cũ trả danh sách đủ năm.
- Điều kiện theo dòng:
  - 47: `assert res.status_code == 200`
  - 49: `assert data['total'] == 5`
  - 50: `assert data['page'] == 1`
  - 51: `assert data['page_size'] == 2`
  - 52: `assert data['total_pages'] == 3`
  - 53: `assert len(data['items']) == 2`
  - 54: `assert data['items'][0]['title'] == '[mẫu 1]'`
  - 58: `assert res3.status_code == 200`
  - 60: `assert len(data3['items']) == 1`
  - 61: `assert data3['items'][0]['title'] == '[mẫu 2]'`
  - 65: `assert res_all.status_code == 200`
  - 66: `assert isinstance(res_all.json(), list)`
  - 67: `assert len(res_all.json()) == 5`

#### T17-02 — Trang thư đã xử lý
- Mã nguồn: `backend/tests/test_pagination_and_views.py:70–101` · `test_processed_emails_pagination`.
- Dựng: S0 + `client`, `clean_records`; Nạp bảy thư; đọc với cỡ ba và không phân trang.
- Kỳ vọng: Ba trang, trang đầu ba; dạng cũ trả đủ bảy.
- Điều kiện theo dòng:
  - 89: `assert res.status_code == 200`
  - 91: `assert data['total'] == 7`
  - 92: `assert data['page'] == 1`
  - 93: `assert data['page_size'] == 3`
  - 94: `assert data['total_pages'] == 3`
  - 95: `assert len(data['items']) == 3`
  - 99: `assert res_list.status_code == 200`
  - 100: `assert isinstance(res_list.json(), list)`
  - 101: `assert len(res_list.json()) == 7`

#### T17-03 — Trang phản hồi có lọc
- Mã nguồn: `backend/tests/test_pagination_and_views.py:104–133` · `test_feedback_pagination`.
- Dựng: S0 + `client`, `clean_records`; Nạp sáu phản hồi; lấy trang bốn và lọc theo agent.
- Kỳ vọng: Hai trang khi chưa lọc; sau lọc tổng ba, trang yêu cầu có hai.
- Điều kiện theo dòng:
  - 120: `assert res.status_code == 200`
  - 122: `assert data['total'] == 6`
  - 123: `assert data['page'] == 1`
  - 124: `assert data['page_size'] == 4`
  - 125: `assert data['total_pages'] == 2`
  - 126: `assert len(data['items']) == 4`
  - 130: `assert res_filtered.status_code == 200`
  - 132: `assert data_fil['total'] == 3`
  - 133: `assert len(data_fil['items']) == 2`

#### T17-04 — Trang phương án
- Mã nguồn: `backend/tests/test_pagination_and_views.py:136–163` · `test_solutions_pagination`.
- Dựng: S0 + `client`, `clean_records`; Nạp năm phương án, lấy cỡ hai và dạng danh sách.
- Kỳ vọng: Ba trang, trang đầu hai; dạng cũ trả đủ năm.
- Điều kiện theo dòng:
  - 151: `assert res.status_code == 200`
  - 153: `assert data['total'] == 5`
  - 154: `assert data['page'] == 1`
  - 155: `assert data['page_size'] == 2`
  - 156: `assert data['total_pages'] == 3`
  - 157: `assert len(data['items']) == 2`
  - 161: `assert res_list.status_code == 200`
  - 162: `assert isinstance(res_list.json(), list)`
  - 163: `assert len(res_list.json()) == 5`
### T18 — `backend/tests/test_pdf_loader.py`


#### T18-01 — Đọc nội dung theo trang
- Mã nguồn: `backend/tests/test_pdf_loader.py:8–31` · `test_pdf_creation_and_loading`.
- Dựng: S0 + `tmp_path`; Tạo PDF hai trang có chữ bằng PyMuPDF.
- Kỳ vọng: Đủ hai trang và hai đoạn mẫu, không phải scan, kích thước dương.
- Điều kiện theo dòng:
  - 26: `assert pdf_doc.total_pages == 2`
  - 27: `assert '[mẫu 1]' in pdf_doc.full_text`
  - 28: `assert '[mẫu 2]' in pdf_doc.full_text`
  - 29: `assert len(pdf_doc.pages) == 2`
  - 30: `assert pdf_doc.is_scan is False`
  - 31: `assert pdf_doc.file_size_bytes > 0`

#### T18-02 — Nhận diện PDF scan
- Mã nguồn: `backend/tests/test_pdf_loader.py:34–48` · `test_scan_pdf_detection`.
- Dựng: S0 + `tmp_path`; Dựng PDF một trang chỉ có hình chữ nhật.
- Kỳ vọng: Một trang, bật cờ scan và có cảnh báo scan.
- Điều kiện theo dòng:
  - 45: `assert pdf_doc.total_pages == 1`
  - 46: `assert pdf_doc.is_scan is True`
  - 47: `assert pdf_doc.warning is not None`
  - 48: `assert 'scan' in pdf_doc.warning.lower()`

#### T18-03 — Giữ văn bản nhiều trang
- Mã nguồn: `backend/tests/test_pdf_loader.py:51–65` · `test_multipage_pdf`.
- Dựng: S0 + `tmp_path`; Tạo PDF năm trang đánh số.
- Kỳ vọng: Đủ năm trang, giữ nội dung trang 3 và 5; không đánh dấu scan.
- Điều kiện theo dòng:
  - 61: `assert pdf_doc.total_pages == 5`
  - 62: `assert len(pdf_doc.pages) == 5`
  - 63: `assert pdf_doc.is_scan is False`
  - 64: `assert '[mẫu 1]' in pdf_doc.full_text`
  - 65: `assert '[mẫu 2]' in pdf_doc.full_text`

#### T18-04 — Chặn byte không phải PDF
- Mã nguồn: `backend/tests/test_pdf_loader.py:68–71` · `test_corrupted_pdf_invalid_bytes`.
- Dựng: S0; Nạp chuỗi byte không có chữ ký PDF.
- Kỳ vọng: ValueError báo sai chữ ký.
- Điều kiện theo dòng:
  - 70: `pytest.raises(ValueError, match='[mẫu 1]')`

#### T18-05 — Chặn PDF rỗng
- Mã nguồn: `backend/tests/test_pdf_loader.py:74–76` · `test_empty_pdf_bytes`.
- Dựng: S0; Nạp chuỗi byte độ dài bằng không.
- Kỳ vọng: ValueError báo PDF rỗng.
- Điều kiện theo dòng:
  - 75: `pytest.raises(ValueError, match='[mẫu 1]')`

#### T18-06 — Áp giới hạn dung lượng
- Mã nguồn: `backend/tests/test_pdf_loader.py:79–89` · `test_oversized_pdf`.
- Dựng: S0 + `tmp_path`; Tạo PDF hợp lệ nhưng đặt dung lượng cho phép bằng không.
- Kỳ vọng: ValueError báo vượt giới hạn.
- Điều kiện theo dòng:
  - 88: `pytest.raises(ValueError, match='[mẫu 1]')`

#### T18-07 — Đọc từ bộ nhớ
- Mã nguồn: `backend/tests/test_pdf_loader.py:92–102` · `test_bytes_input`.
- Dựng: S0 + `tmp_path`; Xuất PDF thành byte; truyền tên tệp khi đọc.
- Kỳ vọng: Giữ tên, đọc đúng nội dung và không gắn cờ scan.
- Điều kiện theo dòng:
  - 100: `assert pdf_doc.filename == '[mẫu 1]'`
  - 101: `assert '[mẫu 2]' in pdf_doc.full_text`
  - 102: `assert pdf_doc.is_scan is False`

#### T18-08 — Tách đoạn từ PDF
- Mã nguồn: `backend/tests/test_pdf_loader.py:105–119` · `test_pdf_chunking_integration`.
- Dựng: S0 + `tmp_path`; Nạp năm trang; chia với mục tiêu 50 token, chồng lấn 10.
- Kỳ vọng: Ít nhất hai đoạn; ước lượng mỗi đoạn không quá 100 token.
- Điều kiện theo dòng:
  - 118: `assert len(chunks) >= 2`
  - 119: `assert all((c.token_estimate <= 100 for c in chunks))`

#### T18-09 — Giữ nội dung khi chia đoạn
- Mã nguồn: `backend/tests/test_pdf_loader.py:122–130` · `test_chunking`.
- Dựng: S0; Chia văn bản ba đoạn với mục tiêu 50 token và chồng lấn 10.
- Kỳ vọng: Có ít nhất một đoạn và còn cụm từ khóa mẫu.
- Điều kiện theo dòng:
  - 129: `assert len(chunks) >= 1`
  - 130: `assert any(('[mẫu 1]' in ch.text for ch in chunks))`
### T19 — `backend/tests/test_projects.py`

- Fixture `api` (21–33): SQLite tạm bật khóa ngoại; thay get_db, cấp TestClient/factory và thu hồi override, dispose.
- Hàm dựng/tra `project` (36–41): Tạo dự án có nhãn, quy tắc hoặc thành viên theo đối số.
  - 40: `assert response.status_code == 201, response.text`

#### T19-01 — Lưu cấu hình dự án
- Mã nguồn: `backend/tests/test_projects.py:44–58` · `test_project_crud_members_config_and_reload`.
- Dựng: S0 + `api`; Tạo dự án hai thành viên, đổi tên/icon/cấu hình rồi đọc và tìm kiếm. Hàm hỗ trợ: project.
- Kỳ vọng: Chuẩn hóa email/vai trò, giữ cấu hình và icon; tìm thấy theo tên mới, từ khóa lạ trả rỗng.
- Điều kiện theo dòng:
  - 47: `assert [(m['email'], m['role']) for m in p['members']] == [('[mẫu 1]', '[mẫu 2]'), ('[mẫu 3]', '[mẫu 4]')]`
  - 52: `assert result.status_code == 200`
  - 53: `assert client.get(f"[mẫu 5]{p['id']}").json()['config'] == {**config, 'inbox_rules': []}`
  - 54: `assert 'default_summary_style' not in result.json()['config']`
  - 56: `assert db.get(ProjectRecord, p['id']).icon == 'rocket'`
  - 57: `assert client.get('[mẫu 6]').json()[0]['title'] == '[mẫu 7]'`
  - 58: `assert client.get('[mẫu 8]').json() == []`

#### T19-02 — Từ chối dự án sai
- Mã nguồn: `backend/tests/test_projects.py:69–72` · `test_reject_invalid_project`.
- Dựng: S0 + `api`; POST dự án với một thuộc tính sai.
- Kỳ vọng: HTTP 422, danh sách dự án vẫn rỗng.
- Biến thể (decorator tại dòng 61–68):
  - T19-02a: tiêu đề trắng.
  - T19-02b: icon không hỗ trợ.
  - T19-02c: email sai.
  - T19-02d: hai email trùng khi chuẩn hóa.
  - T19-02e: vai trò không hỗ trợ.
  - T19-02f: khoảng đồng bộ 29 phút.
  - T19-02g: khoảng đồng bộ 721 phút.
  - T19-02h: nhắc trước 20 phút.
  - T19-02i: khóa cấu hình không hỗ trợ.
  - T19-02j: có ID nhãn nhưng thiếu tên.
- Điều kiện theo dòng:
  - 71: `assert client.post('[mẫu 1]', json={'title': '[mẫu 2]', **payload}).status_code == 422`
  - 72: `assert client.get('[mẫu 1]').json() == []`

#### T19-03 — Giữ chỗ nhãn khi xóa mềm
- Mã nguồn: `backend/tests/test_projects.py:75–87` · `test_label_conflict_is_atomic_and_undo_keeps_reservation`.
- Dựng: S0 + `api`; Hai dự án tranh nhãn; thử đổi, xóa, tái dùng và khôi phục. Hàm hỗ trợ: project.
- Kỳ vọng: 409 không sửa dở tên/thành viên; xóa 204 nhưng không tái dùng nhãn, khôi phục được.
- Điều kiện theo dòng:
  - 81: `assert response.status_code == 409`
  - 83: `assert persisted['title'] == '[mẫu 1]'`
  - 84: `assert persisted['members'][0]['email'] == '[mẫu 2]'`
  - 85: `assert client.delete(f"[mẫu 3]{a['id']}").status_code == 204`
  - 86: `assert client.post('[mẫu 4]', json={'title': '[mẫu 5]', 'config': config}).status_code == 409`
  - 87: `assert client.post(f"[mẫu 3]{a['id']}[mẫu 6]").status_code == 200`

#### T19-04 — Cô lập API tài nguyên
- Mã nguồn: `backend/tests/test_projects.py:90–125` · `test_resources_sessions_and_legacy_endpoints_are_isolated`.
- Dựng: S0 + `api`; Tạo hai dự án chứa tài nguyên và phiên; truy cập từ dự án khác/không gian cũ. Hàm hỗ trợ: project.
- Kỳ vọng: Danh sách không lộ dữ liệu; đọc/sửa/xóa sai phạm vi trả 404, không gọi LLM cho phiên sai.
- Điều kiện theo dòng:
  - 105: `assert client.get(f'[mẫu 1]{endpoint}', params=params).json() == []`
  - 106: `assert client.get('[mẫu 2]', params=params).json()['items'] == []`
  - 107: `assert client.get('[mẫu 3]', params=params).json() == []`
  - 109: `assert client.get(path, params=params).status_code == 404`
  - 110: `assert client.patch(path, params=params, json={'title': '[mẫu 4]'}).status_code == 404`
  - 111: `assert client.delete(path, params=params).status_code == 404`
  - 112: `assert client.get('[mẫu 5]', params=params).status_code == 404`
  - 113: `assert client.get('[mẫu 6]', params=params).status_code == 404`
  - 114: `assert client.get(f"[mẫu 7]{a['id']}[mẫu 8]").json() == {'documents': [], 'emails': []}`
  - 115: `assert client.get(f"[mẫu 7]{b['id']}[mẫu 8]").json()['documents'][0]['id'] == '[mẫu 9]'`
  - 117: `assert client.post('[mẫu 10]', params={'project_id': a['id']}, json={'message': '[mẫu 11]', 'session_id': session['id']}).status_code == 404`
  - 118: `assert client.post('[mẫu 10]', params={'project_id': a['id']}, json={'message': '[mẫu 11]', 'resource_ids': ['[mẫu 9]']}).status_code == 404`
  - 119: `llm.assert_not_called()`
  - 121: `assert client.get('[mẫu 3]', params={'project_id': b['id']}).status_code == 404`
  - 122: `assert client.get(f"[mẫu 7]{b['id']}[mẫu 8]").status_code == 404`
  - 124: `assert client.get('[mẫu 3]', params={'project_id': b['id']}).json()[0]['id'] == session['id']`
  - 125: `assert client.get(f"[mẫu 7]{b['id']}[mẫu 8]").json()['documents'][0]['id'] == '[mẫu 9]'`

#### T19-05 — Cô lập ngữ cảnh hội thoại
- Mã nguồn: `backend/tests/test_projects.py:128–143` · `test_project_chat_persists_only_its_context_without_actions`.
- Dựng: S0 + `api`; Dựng một dự án có tài liệu; giả LLM thành công rồi thất bại; theo dõi tác vụ. Hàm hỗ trợ: project.
- Kỳ vọng: Prompt chứa ngữ cảnh đã chọn; chỉ lưu cặp hỏi/đáp thành công, không chạy hành động hoặc lưu thêm phiên lỗi.
- Điều kiện theo dòng:
  - 136: `assert response.status_code == 200`
  - 137: `assert '[mẫu 1]' in llm.call_args.kwargs['system_prompt']`
  - 138: `actions.assert_not_called()`
  - 140: `assert [m['content'] for m in detail['messages']] == ['[mẫu 2]', '[mẫu 3]']`
  - 142: `assert client.post('[mẫu 4]', params={'project_id': a['id']}, json={'message': '[mẫu 5]'}).status_code == 502`
  - 143: `assert len(client.get('[mẫu 6]', params={'project_id': a['id']}).json()) == 1`

#### T19-06 — Không mượn thư cho digest
- Mã nguồn: `backend/tests/test_projects.py:146–154` · `test_empty_digest_does_not_fall_back_to_another_project`.
- Dựng: S0 + `api`; Chỉ dự án khác có thư; yêu cầu báo cáo của dự án rỗng. Hàm hỗ trợ: project.
- Kỳ vọng: HTTP 200 nhưng tổng số thư bằng không.
- Điều kiện theo dòng:
  - 153: `assert digest.status_code == 200`
  - 154: `assert digest.json()['total_emails'] == 0`

#### T19-07 — Di trú dữ liệu cũ
- Mã nguồn: `backend/tests/test_projects.py:157–171` · `test_migration_preserves_legacy_rows_and_is_repeatable`.
- Dựng: S0 + `tmp_path`, `monkeypatch`; Tạo schema cũ trên SQLite tạm, chạy khởi tạo nhiều lần.
- Kỳ vọng: Nội dung cũ gắn dự án legacy; chỉ một dự án legacy, bảng phiên có cột dự án.
- Điều kiện theo dòng:
  - 168: `assert row == ('legacy', '[mẫu 1]')`
  - 169: `assert conn.exec_driver_sql('[mẫu 2]').scalar() == 1`
  - 170: `assert 'project_id' in {c['name'] for c in inspect(conn).get_columns('chat_sessions')}`

#### T19-08 — Tôn trọng quyền góp phản hồi
- Mã nguồn: `backend/tests/test_projects.py:174–184` · `test_feedback_respects_project_setting_and_isolation`.
- Dựng: S0 + `api`; Hai dự án với thiết lập thu thập khác nhau; gửi phản hồi cả hai. Hàm hỗ trợ: project.
- Kỳ vọng: Nơi tắt trả 403 và thống kê không; nơi bật trả 200 và chỉ đếm một.
- Điều kiện theo dòng:
  - 178: `assert client.patch(f"[mẫu 1]{a['id']}", json={'config': config}).status_code == 200`
  - 180: `assert client.post('[mẫu 2]', params={'project_id': a['id']}, json=feedback).status_code == 403`
  - 181: `assert client.post('[mẫu 2]', params={'project_id': b['id']}, json=feedback).status_code == 200`
  - 182: `assert client.get('[mẫu 2]', params={'project_id': a['id']}).json() == []`
  - 183: `assert client.get('[mẫu 3]', params={'project_id': a['id']}).json()['total_feedback'] == 0`
  - 184: `assert client.get('[mẫu 3]', params={'project_id': b['id']}).json()['total_feedback'] == 1`

#### T19-09 — Cô lập PDF tải lên
- Mã nguồn: `backend/tests/test_projects.py:187–209` · `test_pdf_upload_is_persistent_and_file_cannot_cross_project`.
- Dựng: S0 + `api`; Tải PDF vào dự án, thử đọc chéo rồi xóa/khôi phục dự án. Hàm hỗ trợ: project.
- Kỳ vọng: Byte đúng cho chủ sở hữu; dự án khác hoặc dự án đang xóa trả 404; sau khôi phục đọc lại đúng byte.
- Điều kiện theo dòng:
  - 199: `assert uploaded.status_code == 200, uploaded.text`
  - 201: `assert client.get(f'[mẫu 1]{doc_id}[mẫu 2]', params={'project_id': a['id']}).content == content`
  - 202: `assert client.get(f'[mẫu 1]{doc_id}[mẫu 2]', params={'project_id': b['id']}).status_code == 404`
  - 204: `assert resources['documents'][0]['filename'] == '[mẫu 3]'`
  - 205: `assert resources['documents'][0]['has_file'] is True`
  - 207: `assert client.get(f'[mẫu 1]{doc_id}[mẫu 2]', params={'project_id': a['id']}).status_code == 404`
  - 209: `assert client.get(f'[mẫu 1]{doc_id}[mẫu 2]', params={'project_id': a['id']}).content == content`

#### T19-10 — Không báo tạo nhãn thành công giả
- Mã nguồn: `backend/tests/test_projects.py:212–219` · `test_gmail_label_failure_does_not_report_success`.
- Dựng: S0 + `api`; Giả thiếu xác thực và lỗi Google khi tạo nhãn.
- Kỳ vọng: Danh sách/tạo trả 401 khi chưa đăng nhập; lỗi từ xa thành 502; không phát sinh dự án.
- Điều kiện theo dòng:
  - 215: `assert client.get('[mẫu 1]').status_code == 401`
  - 216: `assert client.post('[mẫu 1]', json={'name': '[mẫu 2]'}).status_code == 401`
  - 218: `assert client.post('[mẫu 1]', json={'name': '[mẫu 2]'}).status_code == 502`
  - 219: `assert client.get('[mẫu 3]').json() == []`

#### T19-11 — Giữ lịch đúng dự án
- Mã nguồn: `backend/tests/test_projects.py:222–234` · `test_calendar_default_and_duplicate_cannot_move_between_projects`.
- Dựng: S0 + `api`; Tạo lịch với mặc định dự án rồi thử tạo trùng trong/ngoài dự án. Hàm hỗ trợ: project.
- Kỳ vọng: Nhắc 15 phút; trùng cùng dự án trả 200, khác dự án trả 409; bản ghi vẫn thuộc dự án đầu.
- Điều kiện theo dòng:
  - 228: `assert first.status_code == 200, first.text`
  - 229: `assert first.json()['event']['reminder_minutes'] == 15`
  - 230: `assert client.post('[mẫu 1]', params={'project_id': a['id']}, json=event).status_code == 200`
  - 231: `assert client.post('[mẫu 1]', params={'project_id': b['id']}, json=event).status_code == 409`
  - 233: `assert db.get(CalendarRecord, first.json()['event']['id']).project_id == a['id']`
  - 234: `assert client.get('[mẫu 1]', params={'project_id': b['id']}).json() == []`

#### T19-12 — Cô lập tệp báo cáo
- Mã nguồn: `backend/tests/test_projects.py:237–248` · `test_report_file_cannot_cross_project_or_legacy_namespace`.
- Dựng: S0 + `api`; Tạo tệp PDF báo cáo riêng rồi thử tải dưới ba phạm vi. Hàm hỗ trợ: project.
- Kỳ vọng: Chủ sở hữu nhận 200, dự án khác và không gian cũ nhận 404.
- Điều kiện theo dòng:
  - 246: `assert client.get(url, params={'project_id': a['id']}).status_code == 200`
  - 247: `assert client.get(url, params={'project_id': b['id']}).status_code == 404`
  - 248: `assert client.get(url).status_code == 404`
### T20 — `backend/tests/test_summary_solution_agents.py`


#### T20-01 — Tách phần tóm tắt
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:63–70` · `test_parse_summary_sections`.
- Dựng: S0; Đọc Markdown tóm tắt có cấu trúc.
- Kỳ vọng: Đúng ý điều hành, ba ý chính, hai cam kết và hai hạn; giữ hạn mẫu.
- Điều kiện theo dòng:
  - 65: `assert '[mẫu 1]' in parsed['executive_summary']`
  - 66: `assert len(parsed['key_points']) == 3`
  - 67: `assert any(('[mẫu 2]' in p for p in parsed['key_points']))`
  - 68: `assert len(parsed['commitments']) == 2`
  - 69: `assert len(parsed['deadlines']) == 2`
  - 70: `assert any(('[mẫu 3]' in d for d in parsed['deadlines']))`

#### T20-02 — Tách phần phương án
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:73–80` · `test_parse_solution_markdown`.
- Dựng: S0; Đọc Markdown phương án có nguyên nhân và ba giai đoạn.
- Kỳ vọng: Có nguyên nhân, ít nhất hai giải pháp mỗi giai đoạn, rủi ro và hai hành động.
- Điều kiện theo dòng:
  - 75: `assert '[mẫu 1]' in parsed['root_cause']`
  - 76: `assert len(parsed['immediate']) >= 2`
  - 77: `assert len(parsed['mid_term']) >= 2`
  - 78: `assert len(parsed['long_term']) >= 2`
  - 79: `assert '[mẫu 2]' in parsed['risks']`
  - 80: `assert len(parsed['action_items']) >= 2`

#### T20-03 — Tóm tắt văn bản ngắn
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:83–95` · `test_summary_agent_short_text`.
- Dựng: S0; Giả phản hồi LLM theo mẫu khi tóm tắt một đoạn.
- Kỳ vọng: Đúng kiểu kết quả, ba ý chính, hai hạn chót và thời gian dương.
- Điều kiện theo dòng:
  - 92: `assert isinstance(res, SummaryResult)`
  - 93: `assert len(res.key_points) == 3`
  - 94: `assert len(res.deadlines) == 2`
  - 95: `assert res.execution_time_seconds > 0`

#### T20-04 — Tóm tắt tài liệu dài
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:98–124` · `test_summary_agent_map_reduce`.
- Dựng: S0; Sinh văn bản dài; giả kết quả riêng cho bước map/reduce.
- Kỳ vọng: Kết quả đúng kiểu, giữ tên tài liệu và có ý chính; không khẳng định số lần gọi.
- Điều kiện theo dòng:
  - 122: `assert isinstance(res, SummaryResult)`
  - 123: `assert res.source_filename == '[mẫu 1]'`
  - 124: `assert len(res.key_points) > 0`

#### T20-05 — Báo scan thay vì tóm tắt
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:127–138` · `test_summary_agent_scanned_pdf`.
- Dựng: S0 + `tmp_path`; Tạo PDF một trang chỉ có hình rồi gọi agent.
- Kỳ vọng: Một trang và tóm tắt điều hành có cảnh báo scan.
- Điều kiện theo dòng:
  - 137: `assert res.total_pages == 1`
  - 138: `assert 'scan' in res.executive_summary.lower()`

#### T20-06 — Đề xuất giải pháp
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:141–158` · `test_solution_agent_propose`.
- Dựng: S0; Giả phản hồi LLM cho vấn đề có bối cảnh và ràng buộc.
- Kỳ vọng: Đúng kiểu kết quả, đúng nguyên nhân, ít nhất hai giải pháp tức thời và hai hành động, thời gian dương.
- Điều kiện theo dòng:
  - 154: `assert isinstance(res, SolutionResult)`
  - 155: `assert '[mẫu 1]' in res.root_cause_analysis`
  - 156: `assert len(res.immediate_solutions) >= 2`
  - 157: `assert len(res.action_items) >= 2`
  - 158: `assert res.execution_time_seconds > 0`

#### T20-07 — Không đổi mô hình khi lỗi
- Mã nguồn: `backend/tests/test_summary_solution_agents.py:161–167` · `test_llm_failure_is_explicit_without_model_switch`.
- Dựng: S0; Giả provider từ chối xác thực.
- Kỳ vọng: Ném LLMError giữ lý do; gọi generate đúng một lần.
- Điều kiện theo dòng:
  - 165: `pytest.raises(LLMError, match='[mẫu 1]')`
  - 167: `generate.assert_called_once()`
### T21 — `backend/tests/test_tasks_and_notifications.py`

- Fixture `setup_database` (13–14): Khởi tạo DB trước mỗi hàm; không xóa toàn bộ hàng. Tự áp dụng.
- Client dùng chung của mô-đun: `TestClient(app)` tại dòng 9.

#### T21-01 — Vòng đời tác vụ
- Mã nguồn: `backend/tests/test_tasks_and_notifications.py:17–60` · `test_task_crud_lifecycle`.
- Dựng: S0 + `setup_database`; Tạo tác vụ ưu tiên cao từ thư; liệt kê, hoàn tất, lọc rồi xóa.
- Kỳ vọng: Khởi tạo pending, có thống kê; thấy tác vụ sau lọc completed; xóa thành công, xóa lần nữa trả 404.
- Điều kiện theo dòng:
  - 27: `assert res.status_code == 200`
  - 30: `assert task_data['title'] == '[mẫu 1]'`
  - 31: `assert task_data['status'] == 'pending'`
  - 32: `assert task_data['priority'] == 'high'`
  - 33: `assert task_data['source_type'] == 'email'`
  - 37: `assert list_res.status_code == 200`
  - 39: `assert 'items' in list_json`
  - 40: `assert 'stats' in list_json`
  - 41: `assert any((t['id'] == task_id for t in list_json['items']))`
  - 45: `assert patch_res.status_code == 200`
  - 46: `assert patch_res.json()['status'] == 'completed'`
  - 50: `assert filtered_res.status_code == 200`
  - 51: `assert any((t['id'] == task_id for t in filtered_res.json()['items']))`
  - 55: `assert del_res.status_code == 200`
  - 56: `assert del_res.json()['success'] is True`
  - 60: `assert check_del.status_code == 404`

#### T21-02 — Lọc tác vụ theo nguồn
- Mã nguồn: `backend/tests/test_tasks_and_notifications.py:63–77` · `test_task_filters_and_grouping`.
- Dựng: S0 + `setup_database`; Tạo hai tác vụ từ các nguồn khác nhau; lọc PDF.
- Kỳ vọng: Có ID từ PDF và không có ID còn lại.
- Điều kiện theo dòng:
  - 70: `assert pdf_res.status_code == 200`
  - 72: `assert any((t['id'] == t1['id'] for t in items))`
  - 73: `assert not any((t['id'] == t2['id'] for t in items))`

#### T21-03 — Liệt kê hẹn sắp tới
- Mã nguồn: `backend/tests/test_tasks_and_notifications.py:80–106` · `test_calendar_upcoming_events`.
- Dựng: S0 + `setup_database`; Ghi sự kiện sau ba giờ; gọi cửa sổ 24 giờ rồi dọn bản ghi.
- Kỳ vọng: HTTP 200, có tổng và danh sách chứa ID sự kiện vừa ghi.
- Điều kiện theo dòng:
  - 98: `assert res.status_code == 200`
  - 100: `assert 'upcoming_count' in data`
  - 101: `assert 'items' in data`
  - 102: `assert any((e['id'] == '[mẫu 1]' for e in data['items']))`

#### T21-04 — Hợp đồng API DPO/nạp lại
- Mã nguồn: `backend/tests/test_tasks_and_notifications.py:109–126` · `test_feedback_dpo_train_and_reload_model`.
- Dựng: S0 + `setup_database`; Yêu cầu ba epoch rồi gọi API nạp mô hình.
- Kỳ vọng: Hai phản hồi 200 và báo thành công; ba dòng log, đường dẫn dữ liệu, tên mô hình, VRAM và cửa sổ ngữ cảnh; không đo chất lượng mô hình.
- Điều kiện theo dòng:
  - 112: `assert train_res.status_code == 200`
  - 114: `assert data['success'] is True`
  - 115: `assert 'logs' in data`
  - 116: `assert len(data['logs']) == 3`
  - 117: `assert 'dataset_path' in data`
  - 121: `assert reload_res.status_code == 200`
  - 123: `assert reload_data['success'] is True`
  - 124: `assert 'model_name' in reload_data`
  - 125: `assert 'vram_estimate' in reload_data`
  - 126: `assert 'context_window' in reload_data`

### Ba kịch bản smoke (ngoài pytest)

#### SM1 — Quan sát vòng quét EML
- Mã nguồn: `backend/scripts/smoke_test_email.py:63–108` · `run_smoke_test`.
- Dựng/thao tác: Khởi tạo DB, ghi EML mẫu có PDF vào thư mục nhận rồi gọi poll_once.
- Điều kiện: In số đã xử lý và bản ghi thư/lịch; dọn EML. Không có assert đối với số lượng hay nội dung.
- Helper `create_sample_eml`: dòng 33–60. Quan sát: 83–99; dọn nguồn: 103–106.
#### SM2 — Thử gửi qua Gmail thật
- Mã nguồn: `backend/scripts/smoke_test_gmail_send.py:30–156` · `run_smoke_test`.
- Dựng/thao tác: Cần cấu hình OAuth; xác thực, lấy hồ sơ và gửi nếu không chọn chỉ xác thực.
- Điều kiện: Thiếu cấu hình hoặc lỗi xác thực/hồ sơ/gửi: thoát 1. Thiếu SENT hoặc không thấy thư đến chỉ cảnh báo.
- Dừng lỗi: 47–56, 68–85, 105–116; xác minh nhãn và thư đến: 118–153. Nhánh chỉ xác thực không gửi thư.
#### SM3 — Thử tạo và xóa lịch Google
- Mã nguồn: `backend/scripts/smoke_test_google_calendar.py:40–105` · `run_smoke_test`.
- Dựng/thao tác: Dùng OAuth; nếu không chọn chỉ xác thực, tạo hẹn có hash rồi tìm và xóa.
- Điều kiện: Thiếu cấu hình: trở về; lỗi xác thực/tạo: thoát 1. Không tìm được trùng hoặc xóa không được chỉ in thông báo.
- Cấu hình và xác thực: 47–67; tạo: 69–89; so ID trùng: 91–96; thử xóa: 98–103.

### Đối chiếu giới hạn chứng cứ

- `backend/tests/test_email_folders_and_digest.py:8–13` nhập `match_folder_rule`; lỗi collection của mô-đun không biến bảy định nghĩa ở đây thành bảy kết quả chạy.
- `backend/tests/test_calendar_extraction.py:124–128` kiểm tra trường đường dẫn ICS rỗng, không quét filesystem; `test_chat_email_draft.py:179–186` kiểm tra phản hồi và MIME, không gọi API đọc lại lịch sử ở hàm đó.
- Smoke chỉ in một số cảnh báo; dòng kết thúc thành công trong mã không thay thế xác minh tự động. Không suy ra kết quả chạy từ số hàm, số biến thể hoặc số assert.
