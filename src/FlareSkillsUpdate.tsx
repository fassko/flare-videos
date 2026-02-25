import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import { loadFont as loadMonoFont } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: inter } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

const { fontFamily: mono } = loadMonoFont("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});

// Flare brand colors — extracted from flare-devs-background.png
const C = {
  bg: "#0D0D0D",        // pure black background
  bgLight: "#111111",   // slightly lifted black
  accent: "#E8003D",    // Flare logo pink-red
  accentDim: "#E8003D1A",
  accentBorder: "#E8003D45",
  pink: "#F590A8",      // light pink from spheres
  crimson: "#9B0030",   // deep crimson from dark spheres
  white: "#FFFFFF",
  offWhite: "#F0F0F0",
  muted: "#787878",     // neutral mid-gray
  termBg: "#0A0A0A",    // near-black terminal
  termBorder: "#222222",
  termHeaderBg: "#0F0F0F",
  green: "#00D4A1",     // success checkmark teal
  yellow: "#FFD166",
  gridLine: "#FFFFFF",  // grid lines are white at low opacity (as in image)
} as const;

// Terminal lines with timing (frame values are relative to Terminal's local frame)
const TERMINAL_LINES = [
  { from: 0,   type: "command",  text: "$ skills update" },         // typing ends ~frame 30
  { from: 32,  type: "blank",    text: "" },
  { from: 35,  type: "info",     text: "Checking for skill updates..." },
  { from: 44,  type: "blank",    text: "" },
  { from: 47,  type: "found",    text: "Found 4 update(s)" },
  { from: 56,  type: "blank",    text: "" },
  { from: 59,  type: "updating", text: "Updating flare-fassets..." },
  { from: 65,  type: "success",  text: "  ✓ Updated flare-fassets" },
  { from: 69,  type: "updating", text: "Updating flare-smart-accounts..." },
  { from: 75,  type: "success",  text: "  ✓ Updated flare-smart-accounts" },
  { from: 79,  type: "updating", text: "Updating flare-fdc..." },
  { from: 85,  type: "success",  text: "  ✓ Updated flare-fdc" },
  { from: 89,  type: "updating", text: "Updating flare-ftso..." },
  { from: 95,  type: "success",  text: "  ✓ Updated flare-ftso" },
  { from: 100, type: "blank",    text: "" },
  { from: 104, type: "final",    text: "✓ Updated 4 skill(s)" },
] as const;

const CHAR_FRAMES = 2;
const CURSOR_BLINK = 15;

const lineColor = (type: string): string => {
  if (type === "command") return C.white;
  if (type === "info") return C.muted;
  if (type === "found") return C.yellow;
  if (type === "updating") return C.muted;
  if (type === "success") return C.green;
  if (type === "final") return C.green;
  return C.white;
};

const Cursor: React.FC<{ frame: number; visible: boolean }> = ({
  frame,
  visible,
}) => {
  const opacity = visible
    ? interpolate(
        frame % CURSOR_BLINK,
        [0, CURSOR_BLINK / 2, CURSOR_BLINK],
        [1, 0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )
    : 0;

  return (
    <span style={{ opacity, color: C.accent, marginLeft: 1 }}>▋</span>
  );
};

const CommandLine: React.FC = () => {
  const frame = useCurrentFrame();
  const text = "$ skills update";
  const totalChars = text.length;
  const typedChars = Math.min(totalChars, Math.floor(frame / CHAR_FRAMES));
  const displayText = text.slice(0, typedChars);
  const isDone = typedChars >= totalChars;

  return (
    <div
      style={{
        fontFamily: mono,
        fontSize: 17,
        lineHeight: "1.75",
        color: C.white,
        display: "flex",
        alignItems: "center",
      }}
    >
      <span style={{ color: C.accent, marginRight: 2 }}>{displayText.startsWith("$") ? "$ " : ""}</span>
      <span>{displayText.startsWith("$") ? displayText.slice(2) : displayText}</span>
      <Cursor frame={frame} visible={!isDone} />
    </div>
  );
};

const TerminalLine: React.FC<{ text: string; type: string }> = ({
  text,
  type,
}) => {
  const frame = useCurrentFrame();

  if (type === "blank") {
    return <div style={{ height: 6 }} />;
  }

  const opacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  const translateY = interpolate(frame, [0, 8], [5, 0], {
    extrapolateRight: "clamp",
    extrapolateLeft: "clamp",
  });

  const color = lineColor(type);
  const isSuccess = type === "success" || type === "final";
  const isFinal = type === "final";

  // Subtle glow scale pulse for final line
  const glowOpacity =
    isFinal
      ? interpolate(frame, [0, 15, 30], [0, 0.8, 0.4], {
          extrapolateRight: "clamp",
          extrapolateLeft: "clamp",
        })
      : 0;

  return (
    <div
      style={{
        fontFamily: mono,
        fontSize: isFinal ? 18 : 17,
        lineHeight: "1.75",
        color,
        opacity,
        transform: `translateY(${translateY}px)`,
        fontWeight: isFinal ? "600" : "400",
        textShadow: isSuccess ? `0 0 16px ${C.green}80` : "none",
        position: "relative",
      }}
    >
      {isFinal && (
        <span
          style={{
            position: "absolute",
            inset: "-4px -8px",
            background: `${C.green}`,
            borderRadius: 4,
            opacity: glowOpacity * 0.12,
            pointerEvents: "none",
          }}
        />
      )}
      {text}
    </div>
  );
};

const Header: React.FC = () => {
  return (
    <div
      style={{
        textAlign: "center",
        marginBottom: 36,
      }}
    >
      {/* Badge */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          backgroundColor: C.accentDim,
          border: `1px solid ${C.accentBorder}`,
          borderRadius: 100,
          padding: "5px 16px",
          marginBottom: 18,
        }}
      >
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            backgroundColor: C.accent,
            boxShadow: `0 0 6px ${C.accent}`,
          }}
        />
        <span
          style={{
            fontFamily: inter,
            fontSize: 12,
            fontWeight: "600",
            color: C.accent,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          skills.sh / flare-foundation
        </span>
      </div>

      {/* Title */}
      <div
        style={{
          fontFamily: inter,
          fontSize: 44,
          fontWeight: "800",
          color: C.white,
          letterSpacing: "-0.025em",
          lineHeight: "1.1",
        }}
      >
        Update your{" "}
        <span
          style={{
            background: `linear-gradient(135deg, ${C.accent} 0%, ${C.pink} 100%)`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Flare AI Skills
        </span>
      </div>

      {/* Subtitle */}
      <div
        style={{
          fontFamily: inter,
          fontSize: 15,
          color: C.muted,
          marginTop: 10,
          letterSpacing: "0.01em",
        }}
      >
        Keep your skills up to date with a single command
      </div>
    </div>
  );
};

const Terminal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 200 },
    durationInFrames: Math.round(fps * 0.65),
  });

  const scale = interpolate(enterProgress, [0, 1], [0.96, 1]);
  const opacity = interpolate(enterProgress, [0, 1], [0, 1]);
  const translateY = interpolate(enterProgress, [0, 1], [-20, 0]);

  return (
    <div
      style={{
        transform: `scale(${scale}) translateY(${translateY}px)`,
        opacity,
        background: C.termBg,
        borderRadius: 14,
        border: `1px solid ${C.termBorder}`,
        overflow: "hidden",
        boxShadow: `0 30px 80px rgba(0,0,0,0.7), 0 0 50px ${C.accent}10`,
        width: "100%",
        maxWidth: 700,
      }}
    >
      {/* Title bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "13px 18px",
          borderBottom: `1px solid ${C.termBorder}`,
          background: C.termHeaderBg,
        }}
      >
        <div style={{ display: "flex", gap: 7 }}>
          {(["#FF5F57", "#FFBD2E", "#28CA40"] as const).map((color, i) => (
            <div
              key={i}
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: color,
              }}
            />
          ))}
        </div>
        <div
          style={{
            flex: 1,
            textAlign: "center",
            fontFamily: inter,
            fontSize: 12,
            color: C.muted,
            letterSpacing: "0.02em",
          }}
        >
          Terminal — zsh
        </div>
        <div style={{ width: 50 }} />
      </div>

      {/* Content */}
      <div
        style={{
          padding: "20px 26px 28px",
        }}
      >
        {/* Command line with typing animation */}
        <Sequence from={0} layout="none">
          <CommandLine />
        </Sequence>

        {/* Remaining terminal lines */}
        {TERMINAL_LINES.slice(1).map((line, i) => {
          if (frame < line.from) return null;
          return (
            <Sequence
              key={i}
              from={line.from}
              layout="none"
             
            >
              <TerminalLine text={line.text} type={line.type} />
            </Sequence>
          );
        })}
      </div>
    </div>
  );
};

export const FlareSkillsUpdate: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "48px 80px",
      }}
    >
      {/* Background image */}
      <Img
        src={staticFile("flare-devs-background.png")}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />

      {/* Main content */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          maxWidth: 720,
        }}
      >
        <Header />

        {/* Terminal slides in after header is established */}
        <Sequence from={20} layout="none">
          <Terminal />
        </Sequence>
      </div>

    </AbsoluteFill>
  );
};
