// Shared drawing for the app icon: two overlapping sticky notes on a dark tile.
export function IconArt({ size }: { size: number }) {
  const n = size * 0.42;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#1c1917",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: n,
          height: n,
          background: "#9FE1CB",
          borderRadius: size * 0.04,
          transform: "rotate(-8deg) translate(-18%, -12%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: n,
          height: n,
          background: "#FAC775",
          borderRadius: size * 0.04,
          transform: "rotate(6deg) translate(16%, 14%)",
        }}
      />
    </div>
  );
}
