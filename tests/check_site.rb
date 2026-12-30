require 'jekyll'
require 'tmpdir'
require 'fileutils'
require 'uri'
require 'json'
require 'digest'
require 'cgi'

def check(condition, message)
  raise message unless condition
end

Dir.mktmpdir('our-life-pages-check-') do |temp|
  temp = File.realpath(temp)
  source = File.join(temp, 'source')
  output = File.join(temp, 'output')
  FileUtils.mkdir_p(source)
  root = File.expand_path('..', __dir__)
  Dir.children(root).each do |name|
    next if %w[.git _site .jekyll-cache .bundle vendor node_modules data .wrangler].include?(name)
    FileUtils.cp_r(File.join(root, name), source)
  end
  File.write(File.join(source, '_posts', '2000-01-01-check.md'), <<~POST)
    ---
    title: "A <shared> story"
    kind: journal
    author: Ella & Blair
    photo: /assets/photos/public.svg
    photo_alt: "A sample photograph"
    photo_crop:
      source: /assets/photos/public.svg
      source_width: 100
      source_height: 80
      x: 10
      y: 5
      width: 60
      height: 40
    ---

    A **shared** page.

    今天好开心![开心](https://ellablair.github.io/our-little-life/assets/bunny-emojis/happy.svg)还想亲亲![亲亲](https://ellablair.github.io/our-little-life/assets/bunny-emojis/kiss.svg)明天见。

    ![Another photograph](/our-little-life/assets/photos/public.svg)

    <figure class="story-image"><img src="/our-little-life/assets/photos/day+night.svg" alt="Our [little] tree" title="Made &quot;together&quot;" loading="lazy"><figcaption>A photo caption &amp; a memory</figcaption></figure>

    <figure class="story-image-crop"><svg viewBox="10 20 60 60" role="img" aria-label="Inline crop"><image href="/our-little-life/assets/photos/public.svg" width="100" height="100" /></svg><figcaption>A cropped inline photograph</figcaption></figure>

    A paragraph before the video.

    <figure class="story-video"><video controls playsinline preload="metadata" src="/our-little-life/assets/photos/sample.mp4"></video><figcaption>A shared moment &amp; a little caption</figcaption></figure>

    A paragraph after the video.
  POST
  File.write(File.join(source, '_posts', '2000-01-02-moment.md'), <<~POST)
    ---
    title: "A photo moment"
    kind: moment
    photo: /assets/photos/public.svg
    photo_crop: {source: /assets/photos/public.svg, source_width: 100, source_height: 100, x: 90, y: 0, width: 80, height: 80}
    ---

    A caption.
  POST
  File.write(File.join(source, '_posts', '2000-01-03-hidden.md'), "---\ntitle: Not published\npublished: false\n---\nHIDDEN_POST_SENTINEL\n")
  File.write(File.join(source, '_posts', '2000-01-04-中文照片.md'), <<~POST)
    ---
    title: 中文照片
    kind: journal
    photo: /assets/photos/回忆.svg
    ---

    ![A memory](/our-little-life/assets/photos/回忆.svg)
  POST
  File.write(File.join(source, '_posts', '2026-12-01-time-zone.md'), <<~POST)
    ---
    title: Published across time zones
    date: 2026-12-01
    kind: journal
    ---

    A published entry must appear even when its calendar date is tomorrow in Los Angeles.
  POST
  File.write(File.join(source, '_drafts', 'private.md'), "---\ntitle: A private draft\n---\nPRIVATE_DRAFT_SENTINEL\n")
  File.write(File.join(source, '_projects', 'calendar-check.md'), "---\nlayout: project\ntitle: Calendar game\ncompleted_on: '2000-01-03'\nsource: /workshop/files/breakout.html.txt\n---\n")
  File.write(File.join(source, '_drafts', 'photos', 'private.svg'), 'PRIVATE_PHOTO_SENTINEL')
  File.write(File.join(source, 'assets', 'photos', 'public.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>')
  File.write(File.join(source, 'assets', 'photos', 'sample.mp4'), 'video-fixture')
  FileUtils.cp(File.join(source, 'assets', 'photos', 'public.svg'), File.join(source, 'assets', 'photos', '回忆.svg'))
  FileUtils.cp(File.join(source, 'assets', 'photos', 'public.svg'), File.join(source, 'assets', 'photos', 'day+night.svg'))
  File.write(File.join(source, '.env'), 'PRIVATE_SECRET_SENTINEL')
  FileUtils.mkdir_p(File.join(source, 'data'))
  File.write(File.join(source, 'data', 'private.txt'), 'PRIVATE_DATABASE_SENTINEL')
  comments = File.join(source, '_data', 'comments', '2000-01-01-check')
  FileUtils.mkdir_p(comments)
  File.write(File.join(comments, 'first.json'), JSON.generate({
    id: 'first', author_id: '125933835', author: 'Blair', created_at: '2026-11-30T23:00:00Z', updated_at: '2026-12-01T08:00:00Z',
    body: 'A note with <script>alert("x")</script>'
  }))
  File.write(File.join(comments, 'outsider.json'), JSON.generate({
    id: 'outsider', author_id: '999', author: 'Outsider', created_at: '2026-11-30T23:00:00Z',
    body: 'UNAUTHORIZED_COMMENT_SENTINEL'
  }))
  chinese_comments = File.join(source, '_data', 'comments', 'post-' + Digest::SHA256.hexdigest('2000-01-04-中文照片'))
  FileUtils.mkdir_p(chinese_comments)
  File.write(File.join(chinese_comments, 'first.json'), JSON.generate({
    id: 'first', post_id: '2000-01-04-中文照片', author_id: '362587048', author: 'Ella', created_at: '2026-12-01T08:00:00Z', body: '中文留言也要保留'
  }))

  image_manifest = JSON.parse(File.read(File.join(source, '_data', 'image_variants.json')))
  responsive_source, responsive_image = image_manifest.first
  File.write(File.join(source, '_posts', '2000-01-05-responsive.md'), <<~POST)
    ---
    title: Responsive media fixture
    kind: journal
    ---
    <img src="/our-little-life#{responsive_source}" alt="A responsive inline memory">
    <svg viewBox="10 20 60 40"><image href="/our-little-life#{responsive_source}" width="2400" height="1800" /></svg>
  POST
  Dir.chdir(source) do
    config = Jekyll.configuration('source' => source, 'destination' => output, 'quiet' => true,
                                  'time' => Time.new(2026, 11, 30, 23, 0, 0, '-08:00'))
    Jekyll::Site.new(config).process
  end
  index = File.read(File.join(output, 'index.html'))
  check(index.include?('class="button letter-cta" href="/our-little-life/journal/"') && index.include?('class="letter-cta-label">Open our story</span>') && index.include?('class="letter-cta-bunny letter-cta-ella" src="/our-little-life/assets/ella-bunny-bow.webp"') && index.include?('class="letter-cta-bunny letter-cta-blair" src="/our-little-life/assets/blair-bunny-glasses-v2.webp"') && !index.include?('class="letter-cta-heart"'), 'The homepage invitation must open the Journal archive with both bunny avatars and no extra heart.')
  calendar_index = index[/<template id="calendar-entries">(.*?)<\/template>/m, 1]
  check(calendar_index && calendar_index.include?('A &lt;shared&gt; story') && calendar_index.include?('Published across time zones') && calendar_index.include?('data-entry-kind="project"'), 'The calendar must index all published entries, independent of homepage preview limits.')
  check(index.scan('class="entry-card"').size <= 2 && index.scan('class="moment"').size <= 4, 'Homepage previews must stay short.')
  %w[preview assets/local-preview.mjs assets/rabbit-village/preview-refinement.mjs admin/preview.mjs admin/preview.css].each do |private_preview|
    check(!File.exist?(File.join(output, private_preview)), "Local preview files must not be published: #{private_preview}")
  end
  check(!index.include?('Local preview') && !index.include?('local-preview.mjs'), 'The public shell must not load local preview controls.')
  check(index.include?('A &lt;shared&gt; story'), "Post titles must be escaped. Rendered headings: #{index.scan(/<h3>.*?<\/h3>/m).join(' ')}")
  check(index.include?('A photo moment'), 'Photo moments must be included.')
  check(index.scan('class="love-calendar"').size == 1, 'The redesign must keep one working calendar, including on phones.')
  check(index.include?('id="prev"') && index.include?('id="next"') && index.include?('id="day-details"'), 'Calendar controls and selected-day links must remain connected.')
  check(index.include?('/our-little-life/admin/#/collections/journal/new') && index.include?('/our-little-life/admin/#/collections/moments/new'), 'Both collections must retain their Add links.')
  check(!index.include?('class="our-story"'), 'The retired introduction must stay removed.')
  check(index.include?('Frieren and Himmel') && index.include?('/our-little-life/assets/frieren-himmel.png'), 'The scrapbook must use the couple artwork with a descriptive alternative.')
  prints = index.scan(/<a class="keepsake-print[^\"]*".*?<\/a>/m)
  check(prints.size == 2 && prints.all? { |print| print.include?('cover-image') && print.include?('/our-little-life/stories/') }, 'Scrapbook prints must use real uploaded covers and link to their posts.')
  check(index.include?('Published across time zones'), 'Explicitly published entries must not be hidden by a later calendar date.')
  journal_archive = File.read(File.join(output, 'journal', 'index.html'))
  check(journal_archive.include?('<span class="paper-title">Published across time zones</span>'), 'The cover card must use the post title when no photograph was selected.')
  check(File.file?(File.join(output, 'stories', '2026', '12', '01', 'time-zone', 'index.html')), 'Published future-dated entries must have a working story page.')
  check(File.file?(File.join(output, 'assets', 'photos', '回忆.svg')), 'Photographs with Chinese filenames must be published.')
  check(File.file?(File.join(output, 'stories', '2000', '01', '04', '中文照片', 'index.html')), 'Chinese post filenames must produce working story pages.')
  chinese_post = File.read(File.join(output, 'stories', '2000', '01', '04', '中文照片', 'index.html'))
  check(chinese_post.include?('data-post-id="2000-01-04-中文照片"') && chinese_post.include?('中文留言也要保留'), 'Comments must render below posts with Chinese filenames.')
  check(index.include?('/our-little-life/assets/style.css'), 'Stylesheet must use the project path.')
  check(journal_archive.include?('/our-little-life/assets/photos/public.svg'), 'Photographs must use the project path.')
  check(!index.match?(/\/api\/|\/auth\/|\/studio/), 'The static site must not require the old server.')
  responsive_post = File.read(File.join(output, 'stories', '2000', '01', '05', 'responsive', 'index.html'))
  check(responsive_post.include?('srcset="/our-little-life/assets/optimized/') && responsive_post.include?('A responsive inline memory'), 'Inline uploads must use responsive copies without changing their alternative text.')
  check(responsive_post.include?('viewBox="10 20 60 40"') && responsive_post.include?('width="2400" height="1800"'), 'Optimized inline crops must preserve original source coordinates.')
  check(responsive_post.include?(responsive_image['variants'].last['path']), 'Inline crop textures must use the generated copy.')
  post = File.read(File.join(output, 'stories', '2000', '01', '01', 'check', 'index.html'))
  check(post.index('<h1>') < post.index('class="cover-image'), 'A post title must appear before its cover photograph.')
  check(post.include?('<strong>shared</strong>'), 'Posts must render Markdown.')
  check(post.match?(/<p>今天好开心<img[^>]*bunny-emojis\/happy\.svg[^>]*>还想亲亲<img[^>]*bunny-emojis\/kiss\.svg[^>]*>明天见。<\/p>/), 'Bunny emojis must render inside the same paragraph as Chinese text.')
  check(post.include?('/our-little-life/assets/bunny-emojis.css'), 'Published stories need inline emoji sizing.')
  %w[love kiss shy hug miss cuddle blush goodmorning sleep date sweetheart promise happy sad angry excited confused cheer wink laugh cry sulk surprised proud snack coffee work study tired sorry thanks ok wait bored sick goodjob].each do |emoji|
    check(File.file?(File.join(output, 'assets', 'bunny-emojis', emoji + '.svg')), 'Every bunny emoji must be published as its own static image.')
  end
  check(post.include?('Our [little] tree') && post.include?('A photo caption &amp; a memory'), 'Photo descriptions and visible captions must render.')
  check(post.include?('viewBox="10 20 60 60"') && post.include?('A cropped inline photograph'), 'Inline crops must retain their frame and caption in the published post.')
  moment = File.read(File.join(output, 'stories', '2000', '01', '02', 'moment', 'index.html'))
  check(!moment.include?('viewBox="90 0 80 80"') && moment.include?('class="cover-image post-photo"'), 'Invalid crops must fall back to the original photo instead of a blank frame.')
  video_tag = post[/<video\b[^>]*>/]
  check(video_tag && video_tag.include?('controls') && video_tag.include?('playsinline') && video_tag.include?('src="/our-little-life/assets/photos/sample.mp4"'), 'Inline videos must render with their uploaded file and playback controls.')
  check(post.include?('A paragraph before the video.') && post.include?('A paragraph after the video.'), 'Video blocks must preserve surrounding story paragraphs.')
  check(post.include?("media-src 'self'"), 'Published posts must allow their own uploaded videos.')
  check(post.include?('viewBox="10 5 60 40"'), 'The chosen crop must render on the published post.')
  check(post.include?('<h2 id="comments-heading">Notes</h2>'), 'Every post must include its comment section.')
  check(post.include?('class="button comment-signin" type="button"') && post.include?('class="comment-signin-note"') && post.include?('<span>Sign in to comment</span>'), 'The illustrated sign-in must remain an accessible real button.')
  check(post.scan('class="notes-unified-logo"').length == 1 && !post.include?('class="notes-reading-bunnies"'), 'Notes must use one unified left-side illustration.')
  check(post.include?('Everyone can read these notes. Only Ella and Blair can sign in and leave a comment.'), 'Comment permissions must be explained in full.')
  check(post.include?('A note with &lt;script&gt;'), 'Comment text must render safely as text.')
  check(post.include?('data-author-id="125933835"') && post.include?('data-revision="2026-12-01T08:00:00Z"'), 'Comment controls need the author ID and latest revision.')
  check(!post.include?('UNAUTHORIZED_COMMENT_SENTINEL'), 'Only Ella and Blair comments may appear on the website.')
  check(post.include?('/our-little-life/admin/#/collections/journal/entries/2000-01-01-check'), 'Entries must link to the website editor.')
  check(index.include?('/our-little-life/admin/'), 'The homepage must link to the website editor.')
  admin = File.read(File.join(output, 'admin', 'index.html'))
  check(admin.include?('data-auth-url='), 'The editor must use its configured sign-in service.')
  check(admin.include?('publishing.js?') && File.file?(File.join(output, 'admin', 'publishing.js')), 'The editor must load explicit draft saving and single-step publishing.')
  check(admin.include?("connect-src 'self' blob:"), 'The editor must be able to save selected local photographs.')
  check(admin.include?("media-src 'self' blob:"), 'Draft videos must be playable from local uploaded blobs.')
  check(File.exist?(File.join(output, 'admin', 'config.yml')), 'The editor content fields must be published.')
  # Verify the patched browser bundle is byte-for-byte the pinned runtime plus the two deletion guards.
  upstream_runtime = File.binread(File.join(root, 'admin', 'vendor', 'decap-3.18.0', 'decap-cms.js'))
  expected_runtime = upstream_runtime.sub("m=0===f[0],y=f[0]===n.children.length-1||t.isVoid(n.children[f[0]+1])", "m=!!f&&f.length===1&&0===f[0]&&!!n.children[0],y=!!f&&f.length===1&&f[0]>=0&&f[0]<n.children.length&&!!n.children[f[0]]&&(f[0]===n.children.length-1||!!n.children[f[0]+1]&&t.isVoid(n.children[f[0]+1]))").sub("const a=0===i[0],s=r.children[i[0]+1],l=i[0]===r.children.length-1||r.isVoid(s)", "const a=!!i&&i.length===1&&0===i[0]&&!!r.children[0],s=i?r.children[i[0]+1]:void 0,l=!!i&&i.length===1&&i[0]>=0&&i[0]<r.children.length&&!!r.children[i[0]]&&(i[0]===r.children.length-1||!!s&&r.isVoid(s))")
  fixed_runtime_path = File.join(output, 'admin', 'vendor', 'decap-3.18.0', 'decap-cms-delete-fix.js')
  check(File.file?(fixed_runtime_path), 'The deletion-safe editor runtime must be published.')
  actual_runtime = File.binread(fixed_runtime_path)
  check(actual_runtime == expected_runtime || actual_runtime == expected_runtime + "\n", 'The fixed runtime must contain only the two expected deletion guards.')
  check(admin.include?('src="vendor/decap-3.18.0/decap-cms-delete-fix.js?v=1"'), 'The editor must load the deletion-safe runtime.')
  manifest = JSON.parse(File.read(File.join(root, 'admin', 'vendor', 'manifest.json')))
  manifest['files'].each do |asset|
    path = File.join(output, 'admin', 'vendor', asset['path'])
    check(File.file?(path), "Missing editor runtime asset: #{asset['path']}")
    check(Digest::SHA256.file(path).hexdigest == asset['sha256'], "Changed editor runtime asset: #{asset['path']}")
  end
  check(!File.exist?(File.join(output, 'editor-auth')), 'The authentication service source must be excluded from the website.')
  check(!File.exist?(File.join(output, 'design.md')) && !File.exist?(File.join(output, '.hallmark')), 'Local design notes and review artifacts must not be published.')
  editor = YAML.safe_load(File.read(File.join(root, 'admin', 'config.yml')))
  check(editor['publish_mode'] == 'editorial_workflow', 'Draft saving must keep drafts off the live publication branch.')
  check(editor.dig('slug', 'encoding') == 'unicode', 'Chinese upload filenames must not be stripped to an empty name.')
  check(editor['public_folder'] == '/our-little-life/assets/photos', 'Embedded photographs must retain the website project path.')
  editor['collections'].select { |collection| collection['folder'] == '_posts' }.each do |collection|
    photo = collection['fields'].find { |field| field['name'] == 'photo' }
    body = collection['fields'].find { |field| field['name'] == 'body' }
    check(collection['fields'].first(3).map { |field| field['name'] } == %w[title author body], 'Title, author choice and story must come before optional post details.')
    author = collection['fields'][1]
    check(author['widget'] == 'story-author' && author['options'] == ['Ella', 'Blair', 'Ella & Blair'] && author['default'] == 'Ella & Blair', 'The writing canvas must offer three author choices while preserving the existing default.')
    check(collection.dig('editor', 'preview') == false && collection['fields'][0]['widget'] == 'journal-title', 'Journal entries must use one integrated writing canvas.')
    check(body['editor_components'].include?('image') && body['editor_components'].include?('video'), 'Stories must allow images and videos between paragraphs.')
    check(body['sanitize_preview'] == true, 'Media support must keep Markdown preview sanitization enabled.')
    check(!photo.key?('media_folder'), 'Cover photographs must inherit the media folder so draft asset lookup matches uploaded files.')
    check(photo['public_folder'] == '/assets/photos', 'Cover photographs must use paths compatible with Jekyll relative_url.')
  end
  check(!File.exist?(File.join(output, 'README.md')), 'The private guide must not be published.')
  check(!File.exist?(File.join(output, 'tests')), 'The test source must not be published.')
  projects = editor['collections'].find { |collection| collection['name'] == 'projects' }
  check(projects && projects['folder'] == '_projects' && projects['create'] == false, 'The editor must allow existing Workshop projects to be edited.')
  check(%w[title description completed_on source download_name cover layout].all? { |name| projects['fields'].any? { |field| field['name'] == name } }, 'Project editing must preserve files and expose completion dates.')

  journal_archive = File.read(File.join(output, 'journal', 'index.html'))
  check(!journal_archive.include?('id="comments"') && !journal_archive.include?('data-post-id="section-journal"'), 'Journal archive must not show a Notes section.')
  village = File.read(File.join(output, 'rabbit-village', 'index.html'))
  check(village.include?('谈情说菜') && village.include?('village-canvas') && village.include?('village-three'), 'Rabbit village must render the shared game and interior view controls.')
  check(village.include?('wss://ours-editor-auth.blairgeng.workers.dev') && village.include?('data-service="https://ours-editor-auth.blairgeng.workers.dev"'), 'The game must connect only to the existing sign-in host.')
  check(!File.exist?(File.join(output, 'node_modules')) && !File.exist?(File.join(output, 'package-lock.json')), 'Game tooling must not be published.')
  check(village.include?('game-forest-v2.css') && !village.include?('type="importmap"'), 'The approved forest release must load under the strict production CSP.')
  client = File.read(File.join(output, 'assets', 'rabbit-village', 'client.mjs'))
  check(client.match?(/['"]\.\/render-forest-v6\.mjs(?:\?[^'"]*)?['"]/) && client.match?(/['"]\.\/interior-forest-v5\.mjs(?:\?[^'"]*)?['"]/), 'The game must use the detailed cottage interior while retaining the approved 2D art, characters and walking animation.')
  check(File.file?(File.join(output, 'assets', 'rabbit-village', 'forest-v2', 'ella-white.png')), 'The approved white Ella sprite must be published.')
  check(!File.exist?(File.join(output, 'assets', 'rabbit-village', 'preview.mjs')), 'Local preview identities must not be published.')
  check(!village.include?('id="village-remember"') && File.file?(File.join(output, 'assets', 'rabbit-village', 'session.mjs')), 'Game sign-in must be remembered automatically with the published session helper.')
  check(village.include?('id="village-meme-toggle"') && village.include?('id="village-memes"') && File.file?(File.join(output, 'assets', 'rabbit-village', 'memes.mjs')), 'The game must publish its in-game meme picker and allowed sticker catalog.')
  workshop = File.read(File.join(output, 'workshop', 'index.html'))
  moments_archive = File.read(File.join(output, 'moments', 'index.html'))
  [index, journal_archive, post, moments_archive, moment, workshop].each do |page|
    check(page.scan('id="opening-song"').length == 1 && page.scan('/assets/opening-song.js').length == 1, 'Each page must have a single music player.')
    check(page.scan('id="music-volume" type="range"').length == 1 && page.include?('aria-label="Music volume"'), 'Each page needs one labelled volume slider.')
    check(page.include?('data-site-root="/our-little-life/"') && page.include?('/assets/navigation.js'), 'Internal navigation must preserve the music player.')
  end
  dividers = [journal_archive, moments_archive, workshop].map do |page|
    page[/<svg class="moments-heart-line"[^>]*>.*?<\/svg>/m]
  end
  check(dividers.all? { |svg| svg && svg.include?('class="heading-rule-stroke"') && svg.include?('class="heading-rule-heart"') } && dividers.uniq.length == 1, 'All three collection headings must use the same separated line and heart decoration.')
  check(!workshop.include?('id="comments"') && !workshop.include?('data-post-id="section-workshop"'), 'Workshop archive must not show a Notes section.')
  check(index.match?(/class="workshop-entry"[^>]*data-entry-title="Calendar game"[^>]*data-date="2000-01-03"/), 'Completed games must supply their real dates to the calendar.')
  check(workshop.include?('宝箱怪Mimic') && workshop.include?('Breakout') && workshop.include?('兔兔甜点雨'), 'Workshop must list the imported games.')
  %w[breakout bunny-sweets].each do |name|
    player = File.read(File.join(output, 'workshop', name, 'index.html'))
    check(player.include?('data-post-id="project-' + name + '"') && player.include?('data-extended-thread="true"'), 'Each project must have its own Notes thread.')
    check(player.include?('/admin/#/collections/projects/entries/' + name), 'Each game must link directly to its editor.')
    check(player.include?('sandbox="allow-scripts allow-forms"') && !player.include?('allow-same-origin'), 'Game scripts must stay isolated from editor sessions.')
    path = File.join('workshop', 'files', name + '.html.txt')
    check(File.binread(File.join(output, path)) == File.binread(File.join(root, path)), 'Published game source must be unchanged and served as text.')
  end
  check(File.read(File.join(output, 'workshop', 'upload', 'index.html')).include?('Only Ella and Blair'), 'Workshop must explain the two-editor upload policy.')
  check(File.read(File.join(output, 'workshop', 'upload', 'index.html')).include?("script-src 'self'; style-src 'self'"), 'The uploader must retain the site inline-script restriction.')
  check(File.read(File.join(output, 'workshop', 'upload', 'index.html')).include?('https://api.github.com'), 'Only the upload page needs the authenticated GitHub connection.')

  files = Dir.glob(File.join(output, '**', '*'), File::FNM_DOTMATCH).select { |path| File.file?(path) }
  files.each do |path|
    body = File.binread(path)
    check(!body.match?(/PRIVATE_\w+_SENTINEL|HIDDEN_POST_SENTINEL/), "Private material leaked into #{path}")
    next unless path.end_with?('.html')
    body.scan(/(?:href|src)="([^"]+)"/).flatten.each do |target|
      target = CGI.unescapeHTML(target)
      next unless target.start_with?('/')
      check(target.start_with?('/our-little-life/'), "A link is missing the project path: #{target}")
      relative = URI::DEFAULT_PARSER.unescape(target.split(/[?#]/).first.sub('/our-little-life/', '')).force_encoding('UTF-8')
      file = File.join(output, relative)
      check(File.file?(file) || File.file?(File.join(file, 'index.html')), "Broken local link: #{target}")
    end
  end
  preview_output = File.join(temp, 'preview-output')
  config = Jekyll.configuration('source' => source, 'destination' => preview_output, 'quiet' => true,
    'config' => [File.join(source, '_config.yml'), File.join(source, 'tests', 'refinement-preview.yml')])
  Dir.chdir(source) { Jekyll::Site.new(config).process }
  preview_home = File.read(File.join(preview_output, 'index.html'))
  [[index, output], [preview_home, preview_output]].each do |home, directory|
    check(home.include?('<button id="opening-song"') && home.include?('/our-little-life/assets/opening-song.js'), 'The homepage must provide music controls.')
    path = 'assets/music/flower-legato.mp3'
    check(home.include?(%(data-track="/our-little-life/#{path}")) && File.size?(File.join(directory, path)), 'Missing Flower music track.')
    download = home[/<a\b[^>]*\bclass="song-download"[^>]*>.*?<\/a>/m].to_s
    check(download.include?(%(href="/our-little-life/#{path}")) && download.include?('download="Flower.mp3"'), 'The song download must match the player.')
    check(download.include?('aria-label="Download Flower (MP3, 4 minutes)"') && download.include?('<svg') &&
          download.gsub(/<[^>]*>/, '').strip.empty?, 'Use an icon-only download link with an accessible track name.')
  end
  preview_editor = File.read(File.join(preview_output, 'admin', 'index.html'))
  preview_game = File.read(File.join(preview_output, 'rabbit-village', 'index.html'))
  check(preview_home.include?("connect-src 'self';") && !preview_home.include?('/assets/comments.js'), "The local shell must block remote connections. Preview=#{config['local_preview'].inspect}; CSP=#{preview_home[/connect-src[^;]+/]}; live comments=#{preview_home.include?('/assets/comments.js')}")
  check(preview_editor.include?('preview.mjs') && !preview_editor.include?('src="publishing.js') && !preview_editor.include?('src="editor.js'), 'The local writing room must never load the real GitHub publisher.')
  check(preview_game.include?('data-preview="true"') && preview_game.include?('data-preview-world="refinement"'), 'The local game must use its isolated save adapter.')
  check(File.file?(File.join(preview_output, 'preview', 'index.html')), 'The local review guide must be available.')
end
puts 'Passed: Markdown, journal and photo pages, project-path links, and draft/secret exclusion.'
