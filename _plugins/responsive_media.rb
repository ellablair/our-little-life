# Enhance CMS-generated story media with build-time copies; keep originals and crop coordinates.
require 'cgi'
require 'uri'
module OursResponsiveMedia
  def responsive_media(html)
    site = @context.registers[:site]
    images = site.data['image_variants'] || {}
    base = site.baseurl.to_s
    lookup = lambda do |url|
      path = URI::DEFAULT_PARSER.unescape(CGI.unescapeHTML(url))
      path = path.delete_prefix(base) if !base.empty? && path.start_with?(base + '/')
      images[path]
    end
    result = html.to_s.gsub(/<img\b[^>]*>/i) do |tag|
      source = tag[/\ssrc=["']([^"']+)["']/i, 1]
      image = source && lookup.call(source)
      next tag unless image && !tag.match?(/\ssrcset=/i)
      sources = image['variants'].map { |v| "#{base}#{v['path']} #{v['width']}w" }.join(', ')
      attributes = " srcset=\"#{CGI.escapeHTML(sources)}\" sizes=\"(max-width: 768px) calc(100vw - 64px), 720px\""
      attributes += " width=\"#{image['width']}\" height=\"#{image['height']}\"" unless tag.match?(/\s(?:width|height)=/i)
      attributes += ' loading="lazy"' unless tag.match?(/\sloading=/i)
      attributes += ' decoding="async"' unless tag.match?(/\sdecoding=/i)
      tag.sub(/\s*\/?>\z/, attributes + '>')
    end
    result.gsub(/<image\b[^>]*>/i) do |tag|
      source = tag[/\shref=["']([^"']+)["']/i, 1]
      image = source && lookup.call(source)
      next tag unless image
      # Only change the texture. SVG viewBox and original source width/height stay intact.
      replacement = CGI.escapeHTML(base + image['variants'].last['path'])
      tag.sub(/(\shref=["'])[^"']+(["'])/i) { "#{$1}#{replacement}#{$2}" }
    end
  end
end
Liquid::Template.register_filter(OursResponsiveMedia)
