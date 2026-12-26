# Hình ảnh cho giao diện cầu lông

Giao diện thường dùng xanh navy cho thanh điều hướng, xanh chanh cho mục đang chọn và xanh dương cho các nút chính. Trên điện thoại, người dùng đổi trang bằng cách vuốt dải mục ở đầu trang hoặc mở menu bằng nút góc trên bên phải.

Các tranh bìa và ảnh nền bên dưới được tạo bằng công cụ image_gen tích hợp. Hình ảnh không chứa tên, ảnh hay dữ liệu đăng ký của nhóm.

## Tết Đinh Mùi 2027

Chủ đề Tết được bật mặc định và không tự tắt theo ngày. Ở cuối trang, chọn **Dùng giao diện thường** hoặc **Bật giao diện Tết 2027**. Trình duyệt ghi nhớ lựa chọn trong `club.tet-2027`.

Hai tranh [dê con đón xuân](../public/images/chibi-tet-goat-1600.webp) và [mèo cam du xuân](../public/images/chibi-tet-cat-1600.webp) có bản WebP rộng 768 và 1600 px. Bìa đổi sau mỗi 6 giây khi hiện trên màn hình. Khi bật chế độ giảm chuyển động, người xem vẫn có thể tự chọn bìa.

[Cành mai và đèn lồng](../public/images/tet-spring.svg), [họa tiết sóng](../public/images/tet-waves.svg) và [biểu tượng cầu lông](../public/images/tet-shuttle.svg) được vẽ bằng SVG. [Phong bao trên thanh menu](../src/Tet.tsx) mở một trong sáu lời chúc theo tên đang chọn. Thiệp được tạo ngay trên thiết bị.

## Nền giao diện

Trang dùng nền xanh nhạt chuyển sắc trong [club.css](../src/club.css). Hai bản thử nghiệm nền mây, [ảnh ngang](./club-sky-wide.webp) và [ảnh dọc](./club-sky-portrait.webp), được lưu tại thư mục thiết kế để tham khảo. Ảnh dọc dùng bản ngang gốc làm tham chiếu.

### Prompt ảnh ngang

```text
Use case: stylized-concept
Asset type: one wide 16:10 full-bleed landscape illustration, the actual BACKGROUND wallpaper of a friendly Vietnamese badminton club website. No UI, absolutely no lettering.
An airy dreamy blue morning sky in a polished Japanese sports anime illustration, a bright playful sense of badminton in the clouds. Intentional asymmetric border composition. Pale luminous powder blue sky melting into an almost white cool blue center. Billowing fluffy white summer cumulus clouds with soft periwinkle and mint-blue cel-shaded shadows frame both extreme side edges, denser toward the lower corners. A few long delicate white and aqua curved flight trails, small scattered white sparkles, rare little butter-yellow four-point star flashes. Hand-painted clean shapes with a soft touch, crisp and refined, beautiful light and depth. No horizon or landscape, all sky.
Composition is critical: almost all of this illustration will be hidden behind website cards. The interesting details must be right against the outer margin. Draw THREE very SMALL detailed white feather badminton shuttlecocks, recognizable tapered conical fan of white feathers, thin blue band and round white cork tip, floating diagonally on elegant airy arcing swooshes. Place one at the extreme LEFT margin about 4% in from the left edge and 27% down, one at the extreme RIGHT margin 4% from right and 53% down, and one on the low LEFT at 7% from left and 79% down. Each shuttle is tiny, roughly 4% of total picture width. Keep a large uninterrupted nearly-white pale icy blue negative space in the center 70% with a few long faint brush wisps. Keep the top center especially clear and light. The edges can be a little more saturated pastel sky blue. The lighting must stay bright and soft throughout. Subtle restrained color, delightful and sportif.
Exclude characters, people, animals, rackets, balls, buildings, trees, mountains, ground, courts, sun disk, sunset, dark colors, scattered confetti, large objects, geometric border, mockup, logo, watermark, text or typography.
```

### Prompt ảnh dọc

```text
Use case: stylized-concept
Asset type: portrait 9:19.5 phone wallpaper. A new PORTRAIT version of this artwork. Use the supplied image as style, light, colors, and subject reference. Make a tall vertical composition with the same hand-painted, bright pale summer sky, soft white clouds with blue and mint anime cel-shaded detail, tiny butter yellow four-point star sparks, fine white swooshing trails and little white feather badminton shuttlecocks with a blue band and round white cork. Airy sporty and playful. This is the actual full bleed background, no UI whatsoever.
Important composition for a narrow vertical phone screen: very light almost-white icy blue negative space in the central 75 percent, with some subtle swooshing arcs and long wispy streaks of ivory, powder blue and pale mint. The outer sides are a little more saturated sky blue. Delicate sunlit cumulus clouds rising from both edges among soft light. The artwork must be most interesting in the very thin margins. Include only TWO tiny white feather badminton shuttlecocks with curved trails. Each is a miniature accent about 4 percent of the entire picture width. One at the extreme left edge, its center at x=5% y=34%, another on the extreme right edge at x=95% y=62%. The feathered shuttles have clean silhouettes and just enough color contrast against blue. Upper 20% especially quiet, pale and light. All sky from top to bottom.
Avoid large objects, sports player, characters, people, animals, balls, buildings, landscape, trees, horizon, ground, rackets, sun disk, dark colors, sunset, busy confetti, typography, text, brands, watermarks, device frame, card, interface, mockup.
```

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

## Bộ ảnh bìa tự chuyển

Ba ảnh dùng [mèo cam](../public/images/chibi-smash-768.webp) làm ảnh tham chiếu. Prompt cuối cùng cho mỗi ảnh gồm phần chung bên dưới, một dòng mới và đoạn riêng của nhân vật. Tất cả được tạo bằng image_gen tích hợp và xuất sang WebP.

### Phần chung

```text
Use case: stylized-concept
Asset type: wide landscape 16:9 full-bleed website cover, one image, no typography.
Use the supplied badminton kitten banner as style and layout reference for another poster in the same collection. Create a completely new illustration for the same Vietnamese badminton club. Replace the cat and reimagine the motion. Match the lovely polished Japanese chibi mascot proportions, dynamic athletic inking, expressive face with oversized glossy eyes, tiny rosy cheeks, crisp cel shading with soft rim lighting, rich color, brushstroke energy and playful star flashes. Original character design.
Composition is critical. Match the reference's asymmetry. Leave the entire left 50% pure deep ink navy (#01194e), quietly blending into color at the right. All characters, gear and bright details stay inside the right half, except subtle perspective court lines at the very bottom. Large expressive face at x=74% of total canvas width. One character, one slim oval badminton racket with fine mesh and a thin shaft, and one small white feather shuttlecock clearly visible. Keep the full silhouette, equipment, ears and shoes inside the canvas, with a narrow safe margin. A glimpse of the net behind the player and a vivid badminton court in perspective on the lower right. No humans, no cats, no other characters, no text, no numbers, no letters, no logos, no UI, no frames, no watermark.
```

### Thỏ trắng

[Bản 768 px](../public/images/chibi-bunny-768.webp) · [Bản 1600 px](../public/images/chibi-bunny-1600.webp)

```text
The athlete is a fluffy snow-white chibi rabbit with pink inner ears streaming back, big plum eyes, a smiling open mouth and a tiny front tooth, in a hot pink headband, rose pink jersey with lilac accents, pleated violet badminton skort and cute pink court shoes. The bunny is airborne in a graceful mid-swing, chasing a white shuttle that hangs just above its head to the left. Racket lifted in the paw on the viewer's right. Ears lifted and angled away from racket. Bright amethyst court, swirling lavender and cherry-blossom pink light trails and little gold sparkles, dreamy violet twilight glow.
```

### Gấu trúc

[Bản 768 px](../public/images/chibi-panda-768.webp) · [Bản 1600 px](../public/images/chibi-panda-1600.webp)

```text
A round fluffy black-and-white chibi giant panda, with cute panda ears, black eye patches and happy dark twinkling eyes. Wearing a turquoise sweatband, mint and teal badminton jersey with lemon stripe, navy sports shorts, white trainers. A springy low defensive lunge with one leg out, swinging a racket in front of its body toward a low white shuttle to the left of the panda on the viewer's lower center-right. Keep the racket head fully inside the right half, to the left of the panda and below its cheek. Show its joyful determined expression, brows and adorable pink cheeks. A bright emerald and turquoise court with arcs of glowing mint, flecks of neon yellow and playful golden four-point sparkles. Keep the happy face large and the whole character tall within the right half.
```

### Vịt vàng

[Bản 768 px](../public/images/chibi-duck-768.webp) · [Bản 1600 px](../public/images/chibi-duck-1600.webp)

```text
A round sunshine-yellow baby duck chibi with little curled feather tuft, smooth orange duck bill, joyful open smile and one eye winking. Wearing a cobalt blue sporty visor cap and sky-blue badminton jersey with orange piping, tiny orange court shoes. Both feet tucked up in a playful, triumphant sideways hop, racket gripped by wing on the viewer's right angled overhead and free wing out to balance. A small white shuttle streaks in, high to the duck's left. A cobalt-blue outdoor badminton court in warm tangerine sunset light, sherbet coral sun disc behind the duck, golden speed swooshes and sparkles spreading on the right, smoothly falling away to deep navy on the left.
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

