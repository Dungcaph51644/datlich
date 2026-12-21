# Hình ảnh cho giao diện cầu lông

Bản giao diện này dùng xanh navy cho thanh điều hướng, xanh chanh cho mục đang chọn và xanh dương cho các nút chính. Trên điện thoại, người dùng đổi trang bằng cách vuốt dải mục ở đầu trang hoặc mở menu bằng nút góc trên bên phải.

Hai ảnh bên dưới được tạo bằng công cụ image_gen tích hợp. Hình ảnh không chứa tên, ảnh hay dữ liệu đăng ký của nhóm.

## Ảnh bìa mèo Chibi

Trình duyệt chọn [bản rộng 768 px](../public/images/chibi-smash-768.webp) hoặc [bản rộng 1600 px](../public/images/chibi-smash-1600.webp). Chữ, ngày và nút xem lịch được hiển thị bằng HTML để phù hợp với chiều rộng màn hình.

### Prompt gốc

```text
Use case: stylized-concept
Asset type: wide 16:9 landscape, full-bleed hero artwork for a Vietnamese badminton club website. Original, exceptionally cute CHIBI BADMINTON KITTEN. Illustration only. No typography.
Draw one adorable fluffy orange tabby kitten with a cream white muzzle and belly, very big shiny deep brown anime eyes full of joy, tiny pink blushing cheeks, smile with pink tongue, tiny fangs, perky ears and a curled striped tail. Oversized round head and tiny chibi body. Wearing a sporty chartreuse headband and bright lime yellow badminton jersey with cobalt blue trim, blue shorts and tiny court shoes. Mid-air in a joyful leaping badminton smash, one paw firmly holding a single badminton racket up and to the right, the other paw out for balance. A small white feather shuttlecock floats above and to the kitten's left. Racket has an elegant oval head with visible string mesh and slim shaft. Silhouette immediately readable even at mobile sizes.
Very important asymmetric composition: the entire LEFT 49% is uninterrupted deep midnight navy blue (#071B45), with an extremely subtle soft blue gradient only, reserved as clear negative space for the website title to be overlaid later. All characters, gear, shuttlecock and bright accents stay in the RIGHT HALF of the image. The kitten is large and engaging, its face centered near x=73%, y=43% of the entire canvas. Keep the ears, tail, feet and racket inside the frame with breathing room on all sides. The character occupies most of the height. Behind the kitten an electric cobalt blue badminton court in perspective, swooping hand-inked cyan speed strokes, curved swoosh and a few golden four-point sparkles and tiny stars, a warm butter-yellow halo of light, fading smoothly into midnight navy toward the left. No dividing line.
Polished Japanese kawaii sports illustration, bouncy gesture, big expressive face, clean thick midnight-blue ink outlines, crisp cel shading with soft glowing highlights and a subtle screen print texture. Saturated inviting colors, uplifting and playful. No humans, no photography, no other characters, no text or lettering, no numbers, no logos or watermarks, no border or UI.
```

## Minh họa từng trang

[Bộ sáu hình WebP](../public/images/club-stickers-960.webp) có nền trong suốt. Tệp chứa ba cột và hai hàng. CSS dùng vị trí nền để chọn đúng hình trên từng trang, giúp trình duyệt tái sử dụng tệp đã tải. Trang lịch không cần tải tệp này.

### Prompt gốc

```text
Use case: stylized-concept
Asset type: a single wide 3:2 aspect ratio TRANSPARENT PNG sprite sheet of 6 illustrated sports-club stickers. Design exactly six separate isolated objects arranged in a strict grid, three equally wide columns and two equally tall rows. Each imaginary cell is a square. Center every sticker in its square, taking 74% of the cell width, preserving generous completely transparent gutters and a safe margin on all sides. No grid lines or labels.
Graphic style: confidently drawn contemporary collectible die-cut vinyl stickers with bold ink navy contour lines, dynamic tilted three-quarter perspective, crisp flat two-tone shading, subtle retro halftone printed texture, clean off-white outer keyline around each silhouette and a narrow offset navy shadow. Vibrant cobalt, warm orange, bright lemon yellow, mint and white. Premium playful athletic brand art. Small matching sparkles close to each object. Silhouettes iconic and readable at small size.
TOP row left to right: (1) a blue clipboard with a white sheet, three big green checkmarks and short navy lines, plus yellow pencil. (2) pair of crossed cobalt and red badminton rackets with ONE white feather shuttlecock in front. (3) a chunky turquoise desk calendar with two ring binders, square date blocks and an orange check mark, no numbers.
BOTTOM row left to right: (4) a mint green wallet with a yellow clasp, coins popping out, and a small blue credit card. (5) tangerine orange rolling travel suitcase with extended handle and small blue airplane flying out from behind. (6) a retro cobalt instant camera with large round lens, a rainbow stripe and a small instant photo of mountains emerging.
Keep each design compact, separated, centered in its cell, similar visual weight. Transparent background. No words, no lettering, no numerals, no logo, no visible grid.
```

[Biểu tượng quả cầu](../public/shuttle.svg) dùng SVG. Nền núi khi chuyến đi chưa có ảnh được vẽ bằng CSS. Khi đã có ảnh bìa, trang ưu tiên hiển thị ảnh của nhóm.

