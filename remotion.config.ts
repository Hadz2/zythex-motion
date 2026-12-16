import { Config } from '@remotion/cli/config';

// High-quality H.264 / AAC delivery masters for TikTok & Reels.
Config.setVideoImageFormat('png');
Config.setCodec('h264');
Config.setVideoBitrate('16M'); // high, constant-quality-agnostic delivery bitrate
Config.setPixelFormat('yuv420p');
Config.setAudioCodec('aac');
Config.setAudioBitrate('320k');
Config.setConcurrency(null);
Config.setChromiumOpenGlRenderer('swangle');
