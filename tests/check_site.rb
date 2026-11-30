require 'jekyll'
require 'tmpdir'
require 'fileutils'
require 'uri'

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
    next if %w[.git _site .jekyll-cache .bundle vendor].include?(name)
    FileUtils.cp_r(File.join(root, name), source)
  end
  File.write(File.join(source, '_posts', '2000-01-01-check.md'), <<~POST)
    ---
    title: "A <shared> story"
    kind: journal
    author: Ella & Blair
    photo: /assets/photos/public.svg
    photo_alt: "A sample photograph"
    ---

    A **shared** page.

    ![Another photograph]({{ '/assets/photos/public.svg' | relative_url }})
  POST
  File.write(File.join(source, '_posts', '2000-01-02-moment.md'), <<~POST)
    ---
    title: "A photo moment"
    kind: moment
    photo: /assets/photos/public.svg
    ---

    A caption.
  POST
  File.write(File.join(source, '_posts', '2000-01-03-hidden.md'), "---\ntitle: Not published\npublished: false\n---\nHIDDEN_POST_SENTINEL\n")
  File.write(File.join(source, '_drafts', 'private.md'), "---\ntitle: A private draft\n---\nPRIVATE_DRAFT_SENTINEL\n")
  File.write(File.join(source, '_drafts', 'photos', 'private.svg'), 'PRIVATE_PHOTO_SENTINEL')
  File.write(File.join(source, 'assets', 'photos', 'public.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>')
  File.write(File.join(source, '.env'), 'PRIVATE_SECRET_SENTINEL')
  FileUtils.mkdir_p(File.join(source, 'data'))
  File.write(File.join(source, 'data', 'private.txt'), 'PRIVATE_DATABASE_SENTINEL')

  Dir.chdir(source) do
    config = Jekyll.configuration('source' => source, 'destination' => output, 'quiet' => true)
    Jekyll::Site.new(config).process
  end
  index = File.read(File.join(output, 'index.html'))
  check(index.include?('A &lt;shared&gt; story'), "Post titles must be escaped. Rendered headings: #{index.scan(/<h3>.*?<\/h3>/m).join(' ')}")
  check(index.include?('A photo moment'), 'Photo moments must be included.')
  check(index.include?('/our-little-life/assets/style.css'), 'Stylesheet must use the project path.')
  check(index.include?('/our-little-life/assets/photos/public.svg'), 'Photographs must use the project path.')
  check(!index.match?(/\/api\/|\/auth\/|\/studio/), 'The static site must not require the old server.')
  post = File.read(File.join(output, 'stories', '2000', '01', '01', 'check', 'index.html'))
  check(post.include?('<strong>shared</strong>'), 'Posts must render Markdown.')
  check(post.include?('Edit this entry on GitHub'), 'Entries must link to the GitHub editor.')
  check(!File.exist?(File.join(output, 'README.md')), 'The private guide must not be published.')
  check(!File.exist?(File.join(output, 'tests')), 'The test source must not be published.')

  files = Dir.glob(File.join(output, '**', '*'), File::FNM_DOTMATCH).select { |path| File.file?(path) }
  files.each do |path|
    body = File.binread(path)
    check(!body.match?(/PRIVATE_\w+_SENTINEL|HIDDEN_POST_SENTINEL/), "Private material leaked into #{path}")
    next unless path.end_with?('.html')
    body.scan(/(?:href|src)="([^"]+)"/).flatten.each do |target|
      next unless target.start_with?('/')
      check(target.start_with?('/our-little-life/'), "A link is missing the project path: #{target}")
      relative = URI.decode_www_form_component(target.split(/[?#]/).first.sub('/our-little-life/', ''))
      file = File.join(output, relative)
      check(File.file?(file) || File.file?(File.join(file, 'index.html')), "Broken local link: #{target}")
    end
  end
end
puts 'Passed: Markdown, journal and photo pages, project-path links, and draft/secret exclusion.'
