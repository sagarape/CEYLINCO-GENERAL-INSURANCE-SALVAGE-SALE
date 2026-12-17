module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: { extend: {
    colors: { navy: "#0B2545", steel: "#13548A", ochre: "#E8A33D", paper: "#F4F6F9", ink: "#14213D" },
    keyframes: { float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-24px)" } } },
    animation: { float: "float 9s ease-in-out infinite" },
  } },
  plugins: [],
};
