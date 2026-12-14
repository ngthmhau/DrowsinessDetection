# SleepAlert – Hệ thống giám sát và cảnh báo buồn ngủ đa nền tảng

SleepAlert là đồ án ứng dụng AI để nhận diện trạng thái mắt từ camera, theo dõi dấu hiệu buồn ngủ và phát cảnh báo cho người dùng khi lái xe hoặc học tập/làm việc.

Ứng dụng sử dụng **React Native và Expo** cho Website, Android và iOS; **FastAPI** cho backend; **YOLOv8** để nhận diện mắt mở/mắt nhắm; **MongoDB Atlas** để lưu tài khoản, phiên giám sát và sự kiện cảnh báo. Các nền tảng dùng chung backend và dữ liệu theo tài khoản.

## 1. Truy cập và trải nghiệm

| Nội dung | Đường dẫn / cách sử dụng |
| --- | --- |
| Website | [Mở SleepAlert](https://sleepalert.54-206-105-107.sslip.io) |
| Kiểm tra backend | [API Health](https://sleepalert.54-206-105-107.sslip.io/api/health) |
| Mã nguồn | [ngthmhau/DrowsinessDetection](https://github.com/ngthmhau/DrowsinessDetection) |
| Trải nghiệm mobile | Quét mã QR Expo Go theo hướng dẫn Android/iOS bên dưới |

### Website

1. Mở Website bằng trình duyệt có hỗ trợ camera.
2. Đăng ký hoặc đăng nhập tài khoản.
3. Vào **Giám sát trực tiếp**, chọn chế độ và cho phép truy cập camera.
4. Cho phép truy cập vị trí nếu muốn tìm điểm nghỉ gần đó.

Website dùng HTTPS để hỗ trợ quyền camera và vị trí. Khi dùng backend AWS, thiết bị chỉ cần kết nối Internet, không cần cùng Wi-Fi với máy phát triển. EC2 và các dịch vụ liên quan cần hoạt động để sử dụng đầy đủ chức năng.

### Android – mở ứng dụng bằng Expo Go

1. Cài Expo Go trên điện thoại Android với phiên bản hỗ trợ SDK của dự án.
2. Mở Expo Go, chọn chức năng **Scan QR code**.
3. Quét mã QR do Expo CLI hiển thị khi người hướng dẫn chạy SleepAlert.
4. Chờ tải dự án, sau đó đăng ký/đăng nhập và cấp quyền camera khi bắt đầu giám sát.

<!-- Chèn ảnh QR Expo Go thực tế tại đây sau khi khởi động server demo. -->

### iOS – mở ứng dụng bằng Expo Go

1. Chuẩn bị Expo Go tương thích với **Expo SDK 58** trên iPhone.
2. Dùng Camera trên iPhone quét QR của server Expo và mở liên kết bằng Expo Go.
3. Đăng nhập cùng tài khoản Expo với Expo CLI nếu Expo Go yêu cầu.
4. Chờ tải dự án, sau đó đăng ký/đăng nhập SleepAlert và cấp quyền camera.


Theo [hướng dẫn Expo hiện tại cho iPhone](https://docs.expo.dev/get-started/set-up-your-environment/?device=physical&mode=expo-go&platform=ios), việc chuẩn bị Expo Go tương thích trên iPhone có thể cần build qua EAS/TestFlight với tài khoản Apple Developer trả phí. Cần xác nhận phiên bản Expo Go trên thiết bị hỗ trợ SDK 58 trước khi demo.

### Chuẩn bị mã QR cho buổi demo

Người chạy dự án mở PowerShell trong thư mục `frontend/`:

```powershell
$env:EXPO_PUBLIC_API_URL = "https://sleepalert.54-206-105-107.sslip.io/api"
npx expo start --go
```

Expo CLI hiển thị mã QR để mở SleepAlert trong Expo Go. README chưa nhúng ảnh QR vì địa chỉ server demo phụ thuộc phiên chạy thực tế; chèn ảnh QR từ terminal vào vị trí ghi chú phía trên khi chuẩn bị tài liệu demo.

- Android và iOS tương thích có thể dùng **cùng mã QR** của dự án; hai vị trí trình bày QR không đồng nghĩa với hai phiên bản ứng dụng độc lập.
- Máy tính phải giữ server Expo hoạt động trong suốt quá trình trải nghiệm.
- Với kết nối LAN mặc định, điện thoại và máy tính cần ở cùng mạng và truy cập được cổng Expo.
- Nếu cần thử qua mạng khác, có thể chạy `npx expo start --go --tunnel` khi máy đã chuẩn bị công cụ tunnel theo [hướng dẫn Expo CLI](https://docs.expo.dev/more/expo-cli/#tunneling). Backend AWS vẫn cần hoạt động.
- Quét QR tải và mở dự án **bên trong Expo Go**, không tạo một ứng dụng SleepAlert độc lập trên thiết bị.

## 2. Chức năng chính

### 2.1. Tài khoản người dùng

- Đăng ký, đăng nhập, xem thông tin tài khoản và đăng xuất.
- Xác thực bằng JWT Bearer Token.
- Mật khẩu được băm bằng scrypt.
- Dữ liệu phiên giám sát và báo cáo được truy vấn theo tài khoản.

### 2.2. Tổng quan

- Tổng thời gian giám sát, tổng cảnh báo, số phiên và thời lượng trung bình.
- Biểu đồ cảnh báo theo ngày và phân bố theo giờ.
- Thông tin khung giờ có nhiều cảnh báo và danh sách phiên gần đây.
- Truy cập nhanh chức năng giám sát và nghỉ ngơi.

### 2.3. Giám sát trực tiếp

- Hai chế độ: **Lái xe** và **Học tập / Làm việc**.
- Camera lấy khung hình định kỳ và gửi đến backend chạy YOLOv8.
- Hiển thị kết quả nhận diện, khung bao và độ tin cậy.
- Phát cảnh báo khi kết quả nhận diện cho thấy mắt nhắm liên tục đạt ngưỡng **1 giây**.
- Cho phép bắt đầu, dừng giám sát và chuyển sang nghỉ ngơi.
- Theo dõi thời gian giám sát, thời gian có dấu hiệu buồn ngủ và thời gian không đủ dữ liệu.

### 2.4. Nghỉ ngơi và tìm điểm nghỉ

- Bộ đếm nghỉ với các lựa chọn 5, 10, 15 hoặc 20 phút; hỗ trợ tạm dừng, tiếp tục và thêm thời gian.
- Phát âm báo khi hết giờ nghỉ.
- Khi chuyển sang nghỉ từ phiên giám sát, hệ thống tạm dừng phiên. Tiếp tục sau nghỉ sẽ sử dụng **phiên cũ**, không tạo phiên mới; thời gian nghỉ không cộng vào thời gian giám sát.
- Trong luồng cảnh báo lái xe, tìm địa điểm gần vị trí người dùng qua **Geoapify Places API**.
- Tìm quán cà phê, bãi đỗ xe và nơi lưu trú trong bán kính **3 km**.
- Lọc trùng, sắp theo khoảng cách và trả tối đa **6 địa điểm**, ưu tiên có đại diện của các nhóm địa điểm khi có dữ liệu.
- Mở Google Maps để chỉ đường. Khoảng cách trong danh sách là đường chim bay, không phải chiều dài tuyến đường.

Chức năng tìm điểm nghỉ dùng API bản đồ và quy tắc lọc, **không dùng mô hình AI để xếp hạng địa điểm**.

### 2.5. Lịch sử

- Xem các phiên giám sát đã lưu, chế độ và thời điểm bắt đầu/kết thúc.
- Mở chi tiết thống kê thời gian, số đợt cảnh báo và đợt dài nhất.
- Chọn 10, 20 hoặc 50 phiên mỗi trang.

### 2.6. Báo cáo

- Chọn 7 ngày, 30 ngày, tất cả hoặc khoảng ngày tùy chỉnh.
- So sánh cảnh báo với kỳ trước khi khoảng thời gian cho phép so sánh.
- Biểu đồ theo ngày, theo giờ và tỷ lệ phiên theo chế độ.
- Danh sách phiên trong kỳ và liên kết tới Lịch sử.
- Phân tích khung giờ hiển thị theo giờ Việt Nam **UTC+7**.

### 2.7. Cài đặt và giao diện

- Chuyển ngôn ngữ tiếng Việt / tiếng Anh.
- Chọn âm cảnh báo buồn ngủ và âm báo kết thúc nghỉ riêng biệt.
- Tải âm thanh cá nhân từ thiết bị theo định dạng và giới hạn hiển thị trong ứng dụng.
- Website dùng sidebar; mobile dùng thanh điều hướng dưới với nút Giám sát nổi ở giữa.
- Năm mục chính: Tổng quan, Giám sát trực tiếp, Lịch sử, Báo cáo, Cài đặt. Nghỉ ngơi nằm trong luồng chức năng, không chiếm một tab riêng.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
| --- | --- |
| Frontend đa nền tảng | React Native, Expo SDK 58, React Native Web |
| Camera và vị trí | Expo Camera, Expo Location |
| Âm thanh và tệp | Expo Audio, Expo Document Picker, Expo File System, Expo Asset |
| Giao diện | React Native SVG, Lucide React Native, Expo Linear Gradient, font Inter |
| Lưu tùy chọn trên thiết bị | AsyncStorage |
| Backend và kiểm tra dữ liệu | Python, FastAPI, Uvicorn, Pydantic |
| AI và xử lý ảnh | Ultralytics YOLOv8, PyTorch, OpenCV, NumPy |
| Cơ sở dữ liệu | MongoDB Atlas, PyMongo |
| Xác thực | PyJWT, scrypt |
| Địa điểm và chỉ đường | Geoapify Places API, Google Maps URL |
| Triển khai Website | AWS EC2, Docker Compose, Nginx, Caddy HTTPS |
| CI/CD và kho image | GitHub Actions, GitHub Container Registry (GHCR), self-hosted runner |
| Build mobile | Expo EAS Build |

AI được sử dụng ở bước **nhận diện mắt mở/mắt nhắm**. Cảnh báo dựa trên kết quả AI kết hợp quy tắc thời gian; thống kê, bộ đếm nghỉ và truy vấn địa điểm là xử lý nghiệp vụ thông thường.

## 4. Luồng hoạt động

```text
Đăng nhập → Chọn chế độ → Cho phép camera → Bắt đầu giám sát
                                             ↓
                       Khung hình → Backend YOLOv8 → Kết quả nhận diện
                                             ↓
                         Frontend theo dõi thời gian mắt nhắm
                                             ↓
                         Cảnh báo → Tiếp tục hoặc nghỉ ngơi
                                             ↓
                           Kết thúc phiên → Lịch sử / Báo cáo
```

Trên Website, Caddy nhận HTTPS và chuyển tới frontend Nginx. Nginx phục vụ giao diện và chuyển các yêu cầu `/api/...` tới FastAPI. Backend xử lý nhận diện, xác thực, truy vấn Geoapify và lưu/truy vấn MongoDB Atlas.

## 5. Cấu trúc thư mục

```text
DrowsinessDetection/
├── .github/workflows/       # CI, xuất Docker image và triển khai EC2
├── backend/                # FastAPI, nhận diện, tài khoản, lịch sử, địa điểm
│   ├── app/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/               # Expo dùng chung cho Web, Android và iOS
│   ├── src/features/       # Các chức năng theo từng màn hình
│   ├── src/shared/         # Giao diện, kiểu chữ, đa ngôn ngữ
│   ├── assets/
│   ├── tests/
│   ├── App.js
│   ├── app.json
│   ├── eas.json
│   ├── Dockerfile
│   └── nginx.conf
├── ml/                     # Huấn luyện, đánh giá và kiểm tra dữ liệu
├── data/                   # Dữ liệu phục vụ mô hình
├── models/                 # Trọng số mô hình, gồm best02.pt
├── docs/
├── compose.yaml            # Chạy frontend/backend bằng Docker local
└── README.md
```

## 6. Yêu cầu môi trường

- Node.js 24 và npm để chạy frontend theo môi trường CI hiện tại.
- Python 3.11 để chạy backend trực tiếp, hoặc Docker Desktop với Docker Compose.
- Mô hình tại `models/best02.pt`.
- MongoDB Atlas hoặc MongoDB local để dùng tài khoản và lưu lịch sử.
- Geoapify API key để tìm điểm nghỉ.
- Thiết bị có camera, trình duyệt hỗ trợ camera và quyền vị trí khi dùng tìm điểm nghỉ.

Các lệnh dưới đây chạy từ thư mục gốc repository, trừ khi có ghi chú khác. Ví dụ dùng PowerShell trên Windows.

## 7. Cấu hình backend

Tạo tệp cấu hình từ mẫu; thực hiện khi chưa có `backend/.env`:

```powershell
Copy-Item backend/.env.example backend/.env
```

Điền các giá trị riêng của môi trường:

```env
SLEEPALERT_MODEL_PATH=./models/best02.pt
MONGODB_URI=mongodb+srv://<database-user>:<encoded-password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DATABASE=sleepalert
SLEEPALERT_JWT_SECRET=<random-secret-at-least-32-characters>
SLEEPALERT_TOKEN_EXPIRES_MINUTES=10080
GEOAPIFY_API_KEY=<your-geoapify-api-key>
```

| Biến | Ý nghĩa |
| --- | --- |
| `SLEEPALERT_MODEL_PATH` | Đường dẫn mô hình. Nếu không đặt, backend mặc định dùng `models/best02.pt` ở thư mục gốc |
| `MONGODB_URI` | Chuỗi kết nối MongoDB local hoặc Atlas |
| `MONGODB_DATABASE` | Tên database, mặc định `sleepalert` |
| `SLEEPALERT_JWT_SECRET` | Khóa ký token, cần chuỗi ngẫu nhiên ít nhất 32 ký tự |
| `SLEEPALERT_TOKEN_EXPIRES_MINUTES` | Thời hạn token tính bằng phút |
| `GEOAPIFY_API_KEY` | Khóa dịch vụ tìm địa điểm, chỉ đặt ở backend |

Có thể tạo JWT secret bằng:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Với Atlas, tạo database user và cấu hình Network Access cho IP máy chạy backend/EC2. Mã hóa các ký tự đặc biệt trong mật khẩu khi đưa vào URI. Không commit `.env`, mật khẩu, JWT secret, khóa Geoapify hoặc khóa SSH.

Nếu chưa cấu hình MongoDB, API nhận diện có thể khởi động nhưng các chức năng tài khoản và lịch sử sẽ không hoạt động đầy đủ. Nếu thiếu Geoapify key, chức năng tìm điểm nghỉ sẽ báo chưa được cấu hình.

## 8. Khởi động backend

### Cách 1: Docker

Tại thư mục gốc, sau khi điền `backend/.env` và có `models/best02.pt`:

```powershell
docker compose up -d --build backend
docker compose logs -f backend
```

Kiểm tra `http://localhost:8000/health`. Thoát chế độ xem log bằng `Ctrl+C`; container vẫn chạy.

### Cách 2: Python trực tiếp

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

API local: `http://localhost:8000`. Tài liệu Swagger local: `http://localhost:8000/docs`.

## 9. Khởi động frontend

Mở terminal khác:

```powershell
cd frontend
npm ci
npm start
```

- Nhấn `w` để mở Website phát triển; hoặc chạy `npm run web`.
- Dùng `npx expo start --go` để mở rõ chế độ Expo Go trên thiết bị tương thích.
- Frontend và backend là hai tiến trình riêng: chạy frontend không tự khởi động backend.

### Kết nối backend local

Website trên máy phát triển dùng backend tại `http://127.0.0.1:8000` khi không có cấu hình khác.

Điện thoại thật cần IP LAN của máy tính, ví dụ:

```powershell
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.10:8000"
npx expo start --go
```

Thay `192.168.1.10` bằng IPv4 lấy từ `ipconfig`. Máy tính và điện thoại cần kết nối được qua mạng LAN; cổng 8000 cần được phép truy cập. Không dùng `localhost` trên điện thoại để gọi backend của máy tính.

### Kết nối backend AWS

```powershell
$env:EXPO_PUBLIC_API_URL = "https://sleepalert.54-206-105-107.sslip.io/api"
npx expo start --go
```

Lệnh trên đặt biến cho phiên PowerShell hiện tại. Nếu ứng dụng đã lưu địa chỉ backend tùy chỉnh trong Cài đặt, kiểm tra địa chỉ đang được dùng. Website production gọi API qua `/api` trên chính tên miền đang mở.

### Chạy cả Website và backend bằng Docker

Quay về thư mục gốc và chạy:

```powershell
docker compose up -d --build
```

- Website: `http://localhost:8080`.
- Backend: `http://localhost:8000`.
- Website Docker gọi backend thông qua reverse proxy `/api`.

Khi truy cập Website từ điện thoại bằng IP LAN qua HTTP, trình duyệt có thể không cấp quyền camera. Dùng Website HTTPS trên AWS để kiểm thử camera web qua Internet.

## 10. Build ứng dụng Android và iOS

Chạy trong `frontend/`:

```powershell
npx eas-cli@latest login
npx expo-doctor
```

Kiểm tra `EXPO_PUBLIC_API_URL` trong profile cần build của `eas.json`. `preview` và `production` hiện trỏ tới backend AWS. Biến `EXPO_PUBLIC_` được đóng gói vào client; không đặt mật khẩu hoặc API key bí mật vào biến này. Xem [biến môi trường Expo](https://docs.expo.dev/guides/environment-variables/).

### Android APK để cài thử/chia sẻ

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Profile `preview` đặt `android.buildType` là `apk`. Khi build thành công, mở link của bản build trên Android để tải và cài APK. Chọn `n` nếu CLI hỏi có cài/chạy trên emulator mà đang muốn dùng máy thật. Giữ signing key hiện tại khi cập nhật để bản mới có thể thay thế ứng dụng cũ.

### iOS trên iPhone thật

Cần tài khoản Apple Developer có quyền tạo chứng chỉ và hồ sơ phân phối. Đăng ký thiết bị trước rồi build:

```powershell
npx eas-cli@latest device:create
npx eas-cli@latest build --platform ios --profile preview
```

Hoàn tất bước đăng ký bằng Safari trên iPhone theo link EAS cung cấp. Bundle identifier hiện tại là `com.ngthmhau.sleepalert`. Bản preview iOS chỉ cài lên thiết bị được phép trong hồ sơ phân phối; không mặc định cài được trên mọi iPhone.

Hai nền tảng dùng chung mã nguồn nhưng có bản build và link cài riêng. Mục này dành cho đóng gói ứng dụng độc lập; phần trải nghiệm bằng QR ở đầu README sử dụng Expo Go. Build lại app không tự triển khai backend, và cập nhật Website không tự thay thế APK/iOS app đã cài. Dự án chưa cấu hình luồng EAS Update để tự phân phối cập nhật JavaScript tới các bản cài.

## 11. API chính

Các đường dẫn dưới đây tính từ backend local `http://localhost:8000`. Khi gọi từ Website/AWS, thêm tiền tố `/api`, ví dụ `/api/health`.

| Method | Endpoint | Chức năng |
| --- | --- | --- |
| GET | `/health` | Kiểm tra dịch vụ nhận diện |
| POST | `/predict` | Nhận ảnh JPEG/PNG qua multipart field `file`, trả kết quả nhận diện |
| POST | `/auth/register` | Đăng ký |
| POST | `/auth/login` | Đăng nhập, nhận token |
| GET | `/auth/me` | Thông tin tài khoản |
| POST | `/history/sessions` | Tạo phiên giám sát |
| POST | `/history/sessions/{id}/progress` | Cập nhật thống kê và các đợt nhắm mắt |
| POST | `/history/sessions/{id}/stop` | Kết thúc phiên |
| POST | `/history/sessions/{id}/events` | Ghi sự kiện cảnh báo |
| GET | `/history/sessions` | Danh sách phiên |
| GET | `/history/sessions/page` | Phân trang với `page`, `page_size` là 10/20/50 |
| GET | `/history/events` | Danh sách sự kiện |
| GET | `/history/summary` | Thống kê tổng hợp |
| GET | `/history/report` | Báo cáo theo `start_date`, `end_date` dạng `YYYY-MM-DD` |
| POST | `/places/nearby` | Tìm điểm nghỉ từ `latitude`, `longitude` |

Các API tài khoản riêng tư, lịch sử và địa điểm yêu cầu header `Authorization: Bearer <token>`. Xem Swagger local để biết schema request/response. `/api/` có thể trả `404 Not Found` do chưa khai báo route gốc; dùng `/api/health` để kiểm tra dịch vụ.

## 12. Kiểm thử

### Frontend

Trong `frontend/`, chạy toàn bộ kiểm thử bằng PowerShell:

```powershell
node --test (Get-ChildItem -LiteralPath tests -Filter '*.test.mjs' | ForEach-Object { $_.FullName })
npx expo-doctor
npx expo export --platform web
```

Kiểm tra bundle mobile:

```powershell
npx expo export --platform android --platform ios
```

Xuất bundle thành công không thay thế việc build native và kiểm thử trên thiết bị thật.

### Backend

Từ thư mục gốc, sau khi cài dependency backend và kích hoạt môi trường Python, chạy:

```powershell
python -m pip install httpx
cd backend
python -m unittest discover -s . -p "test_*.py" -v
```

Các bài kiểm tra bao gồm thống kê phiên, thời gian nghỉ, phân trang, báo cáo và quy tắc tìm địa điểm. Dữ liệu mô phỏng trong kiểm thử không được dùng làm dữ liệu hiển thị của ứng dụng.

### Kiểm thử thủ công trên thiết bị

1. Đăng ký/đăng nhập; kiểm tra trạng thái khi nhập sai thông tin.
2. Chọn từng chế độ; thử cấp và từ chối quyền camera.
3. Kiểm tra nhận diện và âm cảnh báo khi nhắm mắt liên tục.
4. Dừng giám sát, đối chiếu phiên trong Lịch sử và Báo cáo.
5. Nghỉ rồi tiếp tục, kiểm tra vẫn là phiên cũ và thời gian nghỉ được loại trừ.
6. Cấp quyền vị trí, kiểm tra danh sách điểm nghỉ và mở chỉ đường.
7. Kiểm tra chuyển ngôn ngữ, chọn âm báo và bố cục trên màn hình nhỏ.

## 13. Triển khai Website và CI/CD

Luồng đang được cấu hình trong `.github/workflows/ci.yml`:

```text
Push main → Kiểm thử frontend/backend → Build Website
          → Build Docker image → Push GHCR
          → Self-hosted runner trên EC2 pull image → Cập nhật container
          → Kiểm tra Website và API health
```

- CI chạy khi push hoặc tạo pull request vào `main`.
- Xuất image và triển khai chỉ thực hiện cho nhánh `main`, không triển khai trực tiếp từ pull request.
- Image frontend/backend có tag `latest` và tag theo commit `sha-...`.
- CD chạy trên runner có nhãn `sleepalert-deploy`, sử dụng cấu hình `compose.registry.yaml` đã chuẩn bị trên EC2. Tệp này và `Caddyfile` là cấu hình triển khai trên server, không có sẵn trong checkout local hiện tại.
- Backend `.env`, mô hình và dữ liệu cần thiết được chuẩn bị trên server.
- Chỉ khi cả kiểm thử, xuất image và job triển khai thành công thì Website mới nhận phiên bản mới.

Tên miền hiện dùng sslip.io gắn với IP public của EC2. Nếu EC2 đổi IP sau khi stop/start, cần cập nhật tên miền, Caddy, cấu hình CD và API URL cho bản mobile tương ứng. README không giả định tài khoản AWS sẽ tự tắt/mở EC2 theo lưu lượng truy cập.

## 14. Hướng dẫn sử dụng

1. **Đăng nhập:** tạo tài khoản hoặc sử dụng tài khoản đã đăng ký.
2. **Tổng quan:** xem thống kê và các phiên gần đây; nhấn bắt đầu để sang giám sát.
3. **Chọn chế độ:** chọn Lái xe hoặc Học tập / Làm việc rồi bắt đầu.
4. **Giám sát:** cho phép camera, đặt thiết bị để nhìn rõ mắt và theo dõi kết quả trên màn hình.
5. **Khi có cảnh báo:** người dùng lựa chọn tiếp tục hoặc nghỉ ngơi; với chế độ lái xe có thể tìm địa điểm gần đó và mở chỉ đường.
6. **Nghỉ ngơi:** chọn thời gian, bắt đầu đếm, nghe âm khi hết giờ và tiếp tục phiên nếu cần.
7. **Kết thúc:** dừng giám sát để hoàn tất phiên, kiểm tra kết quả ở Lịch sử.
8. **Báo cáo/Cài đặt:** chọn khoảng ngày để phân tích hoặc thay đổi ngôn ngữ, âm báo.

## 15. Phạm vi và giới hạn hiện tại

- Kết quả nhận diện là dấu hiệu ước tính từ trạng thái mắt; không phải xác nhận người dùng đã ngủ hoặc chẩn đoán y khoa.
- Ánh sáng, góc camera, kính đeo và kết nối mạng có thể ảnh hưởng nhận diện. Ngưỡng 1 giây được tính trên chuỗi kết quả hợp lệ; thời điểm cảnh báo thực tế còn phụ thuộc tốc độ lấy ảnh, suy luận và truyền mạng.
- Mô hình xử lý từng khung hình; hệ thống không lưu video camera vào MongoDB. MongoDB lưu tài khoản và dữ liệu thống kê/sự kiện.
- Camera web cần ngữ cảnh bảo mật như HTTPS hoặc localhost. Chế độ nền, khóa màn hình hoặc chính sách trình duyệt/hệ điều hành có thể giới hạn việc lấy hình; mobile native đang xử lý gián đoạn khi ứng dụng chuyển nền.
- Danh sách điểm nghỉ phụ thuộc dữ liệu và khả năng đáp ứng của Geoapify; không bảo đảm mọi địa điểm đang mở cửa hay phù hợp để dừng xe.
- Chưa có chức năng quản trị, thanh toán, OTP quên mật khẩu, đăng nhập mạng xã hội hoặc mô hình AI cá nhân hóa điểm nghỉ.

## 16. Tài liệu tham khảo

- [Mẫu cấu trúc README MDSHOP](https://github.com/mayurdesai32/MDShop-reactNative) – tham khảo cách trình bày tài liệu; chức năng và hướng dẫn trong README này được đối chiếu với SleepAlert.
- [Expo Documentation](https://docs.expo.dev/)
- [Expo Internal Distribution](https://docs.expo.dev/build/internal-distribution/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Ultralytics YOLO Documentation](https://docs.ultralytics.com/)
- [Geoapify Places API](https://apidocs.geoapify.com/docs/places/)
- [MongoDB Atlas Documentation](https://www.mongodb.com/docs/atlas/)
