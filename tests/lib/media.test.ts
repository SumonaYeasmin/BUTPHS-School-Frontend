import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildYouTubeAutoplayEmbedUrl,
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
  isDirectVideoSource,
} from '@/src/features/community/utils/media';

test('YouTube URL extraction and autoplay embed builder', async (t) => {
  await t.test('extracts 11-char video ID from standard watch, short, shorts, live, and embed URLs', () => {
    assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=M7lc1UVf-VE'), 'M7lc1UVf-VE');
    assert.equal(extractYouTubeVideoId('https://youtu.be/M7lc1UVf-VE?si=abc123'), 'M7lc1UVf-VE');
    assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/M7lc1UVf-VE'), 'M7lc1UVf-VE');
    assert.equal(extractYouTubeVideoId('https://www.youtube.com/live/M7lc1UVf-VE?feature=share'), 'M7lc1UVf-VE');
    assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/M7lc1UVf-VE'), 'M7lc1UVf-VE');
    assert.equal(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'), 'M7lc1UVf-VE');
  });

  await t.test('rejects bare channel/homepage URLs and non-YouTube domains', () => {
    assert.equal(extractYouTubeVideoId('https://youtube.com'), null);
    assert.equal(extractYouTubeVideoId('https://www.youtube.com/@channel'), null);
    assert.equal(extractYouTubeVideoId('#official-youtube'), null);
    assert.equal(extractYouTubeVideoId('https://evil-youtube.com/watch?v=M7lc1UVf-VE'), null);
    assert.equal(extractYouTubeVideoId(''), null);
  });

  await t.test('builds clean embed, watch, and muted-autoplay loop URLs', () => {
    assert.equal(
      getYouTubeEmbedUrl('https://youtu.be/M7lc1UVf-VE'),
      'https://www.youtube.com/embed/M7lc1UVf-VE'
    );
    assert.equal(
      getYouTubeWatchUrl('https://www.youtube.com/embed/M7lc1UVf-VE'),
      'https://www.youtube.com/watch?v=M7lc1UVf-VE'
    );

    const autoplayUrl = buildYouTubeAutoplayEmbedUrl('https://www.youtube.com/watch?v=M7lc1UVf-VE');
    assert.ok(autoplayUrl);
    const parsed = new URL(autoplayUrl);
    assert.equal(parsed.pathname, '/embed/M7lc1UVf-VE');
    assert.equal(parsed.searchParams.get('autoplay'), '1');
    assert.equal(parsed.searchParams.get('mute'), '1');
    assert.equal(parsed.searchParams.get('playsinline'), '1');
    assert.equal(parsed.searchParams.get('loop'), '1');
    assert.equal(parsed.searchParams.get('playlist'), 'M7lc1UVf-VE');
    assert.equal(parsed.searchParams.get('enablejsapi'), '1');
  });

  await t.test('detects direct video sources accurately', () => {
    assert.equal(isDirectVideoSource('https://cdn.example.com/campus.mp4'), true);
    assert.equal(isDirectVideoSource('/uploads/intro.webm?v=2'), true);
    assert.equal(isDirectVideoSource('https://www.youtube.com/watch?v=M7lc1UVf-VE'), false);
  });
});
