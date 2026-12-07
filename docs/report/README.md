# Bộ tài liệu DeskHive

Mỗi thư mục `report`, `dev_docs`, `user_docs` có một điểm vào `main.tex` và bản phát hành `main.pdf`. Từ thư mục của từng tài liệu, chạy `tectonic main.tex`, hoặc `xelatex main.tex` hai lần để tạo mục lục. Cần hai phông Times New Roman và Consolas. Tectonic cần Internet lần đầu để lấy gói TeX.

`shared/document.tex` định nghĩa khổ giấy, bìa, danh sách thành viên và mục lục chung. `shared/sgu.png` là ảnh SGU trích từ đối tượng ảnh ở trang 1 của `../baocao.pdf`, có giữ lớp trong suốt. Không dùng ảnh chụp nguyên bìa để tránh mang sang tên đề tài và thông tin của nhóm mẫu.

Báo cáo mở rộng dựa trên `main@861b59a`. Xem [hồ sơ bằng chứng](report/evidence.md), [danh sách rà soát theo trang](report/review.md) và [changelog](report/changelog.md). Mã nguồn báo cáo tách theo các tệp chuyên đề dưới `report/pages`; TikZ vẽ sơ đồ vector trực tiếp vào PDF.

[Báo cáo đồ án](report/main.pdf) là tài liệu độc lập, tập trung vào bài toán, thiết kế, hiện thực và đánh giá. [Hướng dẫn lập trình viên](dev_docs/main.pdf) và [hướng dẫn sử dụng](user_docs/main.pdf) vẫn là tài liệu riêng, không được ghép vào báo cáo và không cần biên dịch lại khi chỉ sửa báo cáo.
