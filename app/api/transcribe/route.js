import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    const elevenLabsFormData = new FormData();
    elevenLabsFormData.append("file", file);
    elevenLabsFormData.append("model_id", "scribe_v2");

    const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
      },
      body: elevenLabsFormData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json({ error: errorData.detail || "Transcription failed" }, { status: response.status });
    }

    const data = await response.json();
    
    // Generate SRT content from segments (prefer segments over words for professional look)
    const segments = data.segments || data.words || [];
    const srtContent = generateSRT(segments);

    return NextResponse.json({ srt: srtContent, segments: segments, text: data.text });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function generateSRT(segments) {
  let srt = "";

  segments.forEach((segment, index) => {
    const start = formatTimeSRT(segment.start);
    const end = formatTimeSRT(segment.end);
    const text = segment.text || segment.word;

    srt += `${index + 1}\n${start} --> ${end}\n${text}\n\n`;
  });

  return srt;
}

function formatTimeSRT(seconds) {
  const date = new Date(0);
  date.setSeconds(seconds);
  const hours = Math.floor(seconds / 3600).toString().padStart(2, "0");
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  const ms = Math.floor((seconds % 1) * 1000).toString().padStart(3, "0");
  return `${hours}:${mins}:${secs},${ms}`;
}
