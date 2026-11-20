# Project 1 — Kế hoạch và nhật ký

Hạn nộp: **11:59 PM, 9/12/2026 (giờ VN)**. Nộp đúng 3 file:
`<student_id>_project1_model.keras`, `<student_id>_project1_reduced_notebook.ipynb`,
`<student_id>_project1_report.pdf` (≤ 30 trang A4).

Student ID: _chưa xác nhận_ (tài khoản GitHub là `s4126139`).

## Đang ở đâu

- **Bước hiện tại:** 0 — Setup.
- **Việc kế tiếp:** cài `.venv` (TensorFlow + CUDA, Jupyter) sau khi bạn duyệt danh sách gói.
- **Đang chặn:** không.

## Nguyên tắc

- Khung làm việc theo chương 6 của *Deep Learning with Python* bản 3 (universal workflow).
- `course-notes/` (notes theo tuần + sách) là **nguồn tham khảo** những gì đã học, không phải giới hạn. Được dùng phương pháp ngoài khóa; phương pháp ngoài phải ghi nguồn (bài báo, tài liệu) để đưa vào mục Sources của report.
- Ràng buộc của đề vẫn giữ: chỉ Keras với backend TensorFlow; không dùng dataset ngoài; trích dẫn code ngoài và khai báo dùng AI.

## Kế hoạch

Mỗi bước có đầu ra và điều kiện xong. Ngày là dự kiến.

### Bước 0 — Setup (20–21/11)

- [x] Git, repo GitHub private `s4126139/Deep_Learning_2026C_Project1`
- [x] `uv init`, ghim Python 3.12, cache trong folder
- [ ] Cài gói vào `.venv`, sinh `uv.lock`
- [ ] Kiểm tra TensorFlow nhận GPU NVIDIA
- [ ] Đăng ký Jupyter kernel trỏ vào `.venv`

**Xong khi:** một notebook chạy được `import keras` với backend TensorFlow và thấy GPU.

### Bước 1 — Define the task (21–23/11) · sách 6.1, 6.3, 6.4

- [ ] Nêu bài toán: phân loại 9 lớp, ảnh xám 32×32
- [ ] EDA: ảnh mẫu, phân bố giá trị, phân bố lớp
- [ ] Kiểm tra chất lượng: ảnh irrelevant, nhãn nghi sai, ảnh gần trùng
- [ ] Chọn thước đo thành công, **sau** EDA (sách: 6.3 Understand your data trước 6.4 Choose a measure of success)

**Thước đo thành công (đề xuất, chốt sau EDA):**

- **Metric chính: accuracy, suy ra từ đề, không phải quy định rõ.** Cell 3 yêu cầu "report classification accuracy" trên tập instructor. Rubric chỉ ghi "designated model performance metric (e.g., accuracy, F1-score)".
- **Metric chẩn đoán** (không dùng để chọn model): confusion matrix, recall từng lớp, macro-F1. Mức quan trọng tùy kết quả EDA về độ cân bằng lớp.
- **Metric hiệu quả:** số tham số trainable; thời gian inference đo với batch cố định, có warm-up, lặp nhiều lần lấy median, ghi rõ phần cứng.
- **Baseline theo lẽ thường:** đoán lớp nhiều nhất và đoán ngẫu nhiên; tính sau EDA.
- **Loss:** `sparse_categorical_crossentropy` (thứ để tối ưu, khác với metric để đánh giá).
- **Quy tắc chọn model:** trong các model có val acc cách model tốt nhất không quá **X** điểm phần trăm, chọn model ít tham số và nhanh nhất. X chốt sau khi có baseline.
- **Không dùng ROC AUC** vì Cell 3 chỉ tính accuracy.

**Xong khi:** có notebook EDA và danh sách ảnh nghi lỗi kèm quyết định xử lý.

### Bước 2 — Chuẩn bị dữ liệu và giao thức đánh giá (23–24/11) · sách 6.5.1, 6.5.2

- [ ] Quyết định xử lý ảnh lỗi/nhãn sai (giữ, bỏ, hay sửa), có lý do
- [ ] Split stratified cố định, ghi seed: train / val / test
- [ ] Preprocessing học từ dữ liệu (`Normalization.adapt`) chỉ fit trên train, đặt trong model
- [ ] Chọn hold-out hay K-fold để so sánh model

**Xong khi:** file chỉ số split đã lưu, ai chạy lại cũng ra đúng split đó.

### Bước 3 — Beat a baseline (24–26/11) · sách 6.5.3

- [ ] Dựng hàm đo: val acc, params, thời gian inference, ghi log mỗi lần chạy
- [ ] Convnet nhỏ theo sách, vượt xa baseline lẽ thường

**Xong khi:** dòng đầu tiên trong nhật ký thí nghiệm, có đủ 3 con số.

### Bước 4 — Scale up cho tới khi overfit (26–28/11) · sách 6.6

- [ ] Tăng tầng, độ rộng, số epoch cho tới khi val loss bắt đầu xấu đi
- [ ] Vẽ learning curve train/val

**Xong khi:** biết model cỡ nào thì đủ sức chứa.

### Bước 5 — Regularize và tune (28/11–3/12) · sách 6.7, cộng phương pháp ngoài sách

- [ ] Ablation kiến trúc: BatchNorm, residual, `SeparableConv2D`, `GlobalAveragePooling2D`
- [ ] Regularisation: dropout, weight decay, data augmentation (đo từng loại, không giả định)
- [ ] Hyperparameter: learning rate, schedule, optimizer, batch size
- [ ] Quét kích thước model, vẽ val acc theo số tham số
- [ ] Phương pháp ngoài sách cân nhắc (mỗi cái cần trích nguồn): label smoothing, cosine LR schedule, AdamW, knowledge distillation (thầy lớn → trò nhỏ, có lợi cho xếp hạng hiệu quả), phát hiện nhãn nhiễu bằng out-of-fold loss

**Xong khi:** có bảng so sánh và một cấu hình được chọn theo quy tắc ở bước 1.

### Bước 6 — Đánh giá cuối (3–5/12) · cuối mục 6.7

- [ ] Chốt cấu hình (có train lại trên train+val hay không: quyết định ở đây)
- [ ] Đánh giá test **một lần duy nhất**
- [ ] Phân tích lỗi: confusion matrix, ảnh bị phân loại sai
- [ ] Đo params và thời gian inference trên CPU và GPU
- [ ] Lưu `<student_id>_project1_model.keras`

**Xong khi:** có file model cuối và các con số đưa vào report.

### Bước 7 — Nộp bài (5–8/12) · sách 6.8

- [ ] Notebook rút gọn 3 cell; chạy được cả Cell 2 → 3 và Cell 1 → 3 từ kernel mới
- [ ] Notebook thí nghiệm đầy đủ theo các mục report của đề
- [ ] Xuất PDF ≤ 30 trang, kiểm tra độ đọc được
- [ ] Academic honesty statement, AI disclosure, nguồn trích dẫn

**Dự phòng:** 8–9/12.

## Nhật ký

### 2026-11-20

- Đọc đề, rubric; tóm tắt project.
- Xóa `Design Development and Prototyping 2 (30%).pdf` (rubric Project 2, không cần cho Project 1).
- Đăng nhập lại `gh` (token cũ của `kainguyen25` hết hạn) bằng tài khoản `s4126139`.
- Tạo repo GitHub private `s4126139/Deep_Learning_2026C_Project1`, push `main`.
- Kiểm tra dữ liệu: shape, dtype, khoảng giá trị, phân bố lớp, ảnh trùng chính xác (xem mục Dữ liệu).
- Xem ảnh mẫu: giống phổ tần số (đốm sáng giữa, vệt và họa tiết đối xứng).
- Kiểm tra phần cứng: 2 GPU (RTX 4070 Laptop 8 GB, Intel UHD iGPU), 32 luồng CPU.
- Kiểm tra skills: không có skill riêng cho Keras/TF/Jupyter. Máy chưa có `jupyter`, `nbconvert`, `pandoc`, `xelatex`.
- Kiểm tra PyPI: TensorFlow 2.21.0 chỉ có wheel cho Python 3.10–3.13.
- `uv init --bare`, ghim Python 3.12, đặt `cache-dir = ".uv-cache"`, thêm `.uv-cache/` vào `.gitignore`.
- Thống nhất khung 8 bước theo chương 6. Metric mới là đề xuất, chốt sau EDA.
- Đếm nhãn ở trên chỉ là nhìn lướt khi tư vấn, không phải EDA.
- Kiểm tra lại đề và rubric: không nói thẳng metric chấm điểm là accuracy (xem bước 1).
- Tạo file này.

## Quyết định

| Ngày | Quyết định | Lý do |
|---|---|---|
| 20/11 | Python 3.12, giới hạn `<3.13` | TF 2.21 không có wheel cho 3.14; 3.12 có sẵn trên máy. |
| 20/11 | Mọi thứ cài trong folder (`.venv`, `.uv-cache`) | Xóa gọn khi xong. |
| 20/11 | Khung theo chương 6 của sách; `course-notes/` là nguồn tham khảo, được dùng phương pháp ngoài khóa nếu ghi nguồn | Notes và sách là những gì đã học, không giới hạn phương pháp. |
| 20/11 | Train từ đầu, không dùng pretrained ImageNet | Ảnh giống phổ tần số, khác xa ảnh tự nhiên. |

## Nhật ký thí nghiệm

Mỗi lần train ghi một dòng. Val acc, params và thời gian inference ghi cùng nhau.

| # | Ngày | Mô hình / thay đổi | Seed | Params | Val acc | Inference (ms/batch, phần cứng) | Ghi chú |
|---|---|---|---|---|---|---|---|

## Môi trường

- Linux, 32 luồng CPU, 2 GPU: NVIDIA RTX 4070 Laptop 8 GB (driver 615.78), Intel UHD (iGPU). Chỉ GPU NVIDIA dùng được cho TensorFlow.
- Python 3.12.13 (uv). Phiên bản gói: ghi sau khi cài, nguồn là `uv.lock`.

## Dữ liệu (kiểm tra sơ bộ, chưa phải EDA)

- 30.000 ảnh `(32, 32)`, `float32`, giá trị trong [0, 1], không NaN.
- Không có ảnh trùng chính xác.
- Phân bố lớp: a 3334, b 3366, c 3446, d 3309, e 3066, f 3331, g 3492, h 3293, k 3363.
- Độ sáng trung bình mỗi ảnh: 0.20–0.37; độ lệch chuẩn mỗi ảnh: 0.13–0.21.
- Chưa kiểm tra: ảnh irrelevant, nhãn sai, ảnh gần trùng.

## Câu hỏi mở

- Xác nhận student ID.
- Hỏi giảng viên/Canvas: "designated performance metric" của Project 1 có phải accuracy không?
- Nhật ký thí nghiệm: ghi tay ở đây, hay để code tự ghi vào `experiments.csv`?
- Cách xuất PDF: `nbconvert --to webpdf` (Chromium) hay LaTeX.
- Ngôn ngữ: file này viết tiếng Việt; report bắt buộc tiếng Anh.
