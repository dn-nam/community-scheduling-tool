# Đồng Hành Mentorship: hướng dẫn cài đặt

Cần khoảng một giờ, chưa kể thời gian chờ tên miền. Không cần biết lập trình. Tên các nút có thể thay đổi đôi chút theo thời gian.

**Hãy tạo mọi tài khoản bằng email của Đồng Hành**, không dùng email riêng của tình nguyện viên, và cất mật khẩu ở nơi chung, an toàn.

Bạn cần: [Supabase](https://supabase.com), [Resend](https://resend.com), [GitHub](https://github.com), [Vercel](https://vercel.com) và một tên miền (ví dụ `example.org`).

> **Trước khi bắt đầu:** gói miễn phí của Vercel dành cho cá nhân, phi thương mại. Hãy hỏi Vercel xem Đồng Hành có được dùng không.

## 1. Cơ sở dữ liệu (Supabase)

1. Tạo một project. Chọn khu vực **Singapore**.
2. Mở **SQL Editor**, dán toàn bộ nội dung file `supabase/schema.sql` rồi bấm **Run**. Chỉ làm một lần.
3. Vào **Project Settings > API Keys**, sao chép **publishable key** và **secret key**. Sao chép cả địa chỉ project (`https://….supabase.co`).

Secret key mở được toàn bộ dữ liệu. Không gửi qua email hay tin nhắn.

## 2. Email (Resend)

1. Ở mục **Domains**, thêm tên miền, rồi thêm các bản ghi DNS được hiển thị tại nơi bạn mua tên miền. Chờ đến khi hiện **Verified**.
2. Ở mục **API Keys**, tạo một key và sao chép lại.
3. Trong Supabase, mở **Authentication > Emails > SMTP Settings**, bật custom SMTP và điền:
   - Email người gửi: `no-reply@ten-mien-cua-ban`, tên người gửi: `Đồng Hành Mentorship`
   - Host `smtp.resend.com`, port `465`, username `resend`, password: API key của Resend
4. Vào **Authentication > Emails**, sửa **cả hai** mẫu **Magic link or OTP** và **Confirm sign up**. Thay nội dung bằng đoạn sau để người dùng nhận mã thay vì link:

   ```html
   <p>Mã đăng nhập của bạn / Your sign-in code:</p>
   <h1>{{ .Token }}</h1>
   <p>Quỹ học bổng Đồng Hành</p>
   ```

5. Lúc đầu Supabase chỉ cho gửi 30 email đăng nhập mỗi giờ. Hãy tăng số này ở **Authentication > Rate Limits** trước ngày ra mắt. Gói miễn phí của Resend gửi tối đa 100 email mỗi ngày, nên hãy mời mọi người theo từng nhóm.

## 3. Trang web (GitHub và Vercel)

1. Trên GitHub, tạo một repository **private** và tải các file trong thư mục này lên. Không tải `node_modules` và `.env.local`.
2. Trên Vercel, chọn **Add New > Project** và chọn repository đó.
3. Trước khi bấm Deploy, thêm các **Environment Variables**:

| Tên | Giá trị |
| --- | --- |
| `SUPABASE_URL` | Địa chỉ project ở bước 1 |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key |
| `ADMIN_EMAILS` | Email các điều phối viên, cách nhau bằng dấu phẩy |
| `COORDINATOR_EMAIL` | Một email để nhận thư trả lời và thông báo |
| `RESEND_API_KEY` | Key của Resend |
| `EMAIL_FROM` | `no-reply@ten-mien-cua-ban` |
| `CRON_SECRET` | Một chuỗi ngẫu nhiên, ít nhất 30 chữ và số |
| `APP_NAME` | Tên hiện trên trang web và trong email. Không bắt buộc: nếu bỏ trống sẽ là `Đồng Hành Mentorship` |
| `SITE_URL` | `https://mentor.ten-mien-cua-ban`, chỉ cần khi bạn thêm địa chỉ riêng ở **Settings > Domains** |

4. Bấm **Deploy**. Nếu sau này đổi biến nào, phải deploy lại thì mới có hiệu lực.
5. Trong Supabase, mở **Authentication > URL Configuration** và đặt **Site URL** là địa chỉ trang web của bạn.

## 4. Đăng nhập bằng Google (không bắt buộc)

1. Trong [Google Cloud Console](https://console.cloud.google.com), tạo OAuth client loại **Web application**. Địa chỉ redirect là `https://PROJECT-CUA-BAN.supabase.co/auth/v1/callback`.
2. Trong Supabase, mở **Authentication > Sign In / Providers > Google**, dán client ID và secret.
3. Ở **URL Configuration > Redirect URLs**, thêm `https://trang-web-cua-ban/auth/callback`.
4. Trên Vercel, đặt `GOOGLE_LOGIN` là `true` rồi deploy lại.

## 5. Link Google Meet (không bắt buộc)

Mỗi buổi hẹn sẽ có một link Google Meet riêng, nên mentor không cần tự tạo. Nếu bỏ qua bước này, mỗi mentor phải dán link họp của mình.

1. Trong [Google Cloud Console](https://console.cloud.google.com), mở **APIs & Services > Library**, tìm **Google Meet REST API** và bấm **Enable**.
2. Thiết lập **OAuth consent screen** nếu được hỏi, đặt tên ứng dụng là `Đồng Hành Mentorship`. Nếu dùng Google Workspace, chọn **Internal**. Nếu không, chọn **External** rồi bấm **Publish app**. Nếu để ở chế độ "Testing", Google sẽ ngắt kết nối sau mỗi 7 ngày.
3. Tạo OAuth client loại **Web application**, hoặc dùng lại client ở bước 4. Thêm địa chỉ redirect `https://trang-web-cua-ban/admin/google`. Địa chỉ này phải khớp hoàn toàn với địa chỉ trang web.
4. Trên Vercel, thêm `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` rồi deploy lại.
5. Trên trang web, mở **Điều phối > Link Google Meet** và bấm **Kết nối Google**. Chọn tài khoản của Đồng Hành, không dùng tài khoản riêng của tình nguyện viên. Google có thể cảnh báo ứng dụng chưa được xác minh: đây là ứng dụng của chính bạn, nên hãy chọn **Advanced** rồi tiếp tục.

Ai có link của buổi hẹn đều vào được, nên mọi người không nên chia sẻ link.

## 6. Thử trước khi mời mọi người

Dùng ba địa chỉ email của chính bạn.

- [ ] Đăng nhập bằng email điều phối viên. Bạn sẽ thấy trang **Điều phối**.
- [ ] Đăng ký làm mentor, rồi duyệt người đó. Điền giờ rảnh, và link họp nếu bạn bỏ qua bước 5.
- [ ] Dán email một học sinh vào **Duyệt trước bằng email**, đăng nhập bằng email đó và đặt hẹn.
- [ ] Cả hai người nhận được email, ghi đúng giờ nơi họ sống.
- [ ] Mở link họp với vai cả hai người, trên hai thiết bị **không** đăng nhập tài khoản Google của Đồng Hành. Cả hai vào được mà không phải chờ duyệt.
- [ ] Hủy buổi hẹn. Cả hai đều nhận được email.
- [ ] Sáng hôm sau, xem mục **Logs** trên Vercel để chắc rằng `/api/daily` đã chạy.

## Vận hành

- **Hằng tuần:** duyệt những người đang chờ. Mỗi sáng bạn sẽ nhận được email nếu có người chờ.
- **Hằng tháng:** ở trang Điều phối, tải **Bản sao lưu đầy đủ** và cất ở nơi an toàn, vì trong đó có thông tin cá nhân. Gói miễn phí không tự sao lưu, và việc khôi phục cần người biết lập trình.
- **Nếu trang web ngừng chạy:** hãy mở Supabase trước tiên. Project miễn phí bị tạm dừng sau khoảng một tuần ít hoạt động. Tác vụ chạy hằng ngày giúp giảm khả năng này nhưng không bảo đảm. Bấm **Restore** để mở lại.
- **Nếu nhận được email báo cần kết nối lại Google:** mở trang Điều phối và bấm **Kết nối lại**. Trong lúc đó mọi người vẫn đặt hẹn được.
- **Nếu ai đó đăng ký nhầm vai trò:** từ chối, mở **Quản lý**, xóa tài khoản và nhờ họ đăng ký lại.
- **Nếu ai đó yêu cầu xóa dữ liệu:** tạm dừng tài khoản, rồi xóa.

![Trang Điều phối](images/coordinator.png)
