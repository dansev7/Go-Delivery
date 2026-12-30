/** Roofs of Addis Ababa: blocks, a dome and the round houses. At night some windows are lit. */
export const City = ({ night, colour = night ? '#4d2343' : '#32102a' }: { night?: boolean; colour?: string }) => (
  <svg className="city" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path fill={colour} d="M0 190V118h70V70h76v60h42V38h58v78h50V84a40 40 0 0 1 80 0v28h36V52h22V20h16v32h22v84h58V74h72v40h40a58 58 0 0 1 116 0h34V44h62v66h54V88h102v36a36 36 0 0 1 72 0h28V58h200v132z" />
    {night && <g fill="#ffb800">{[[86, 88], [110, 104], [204, 60], [222, 88], [204, 116], [406, 74], [424, 102], [510, 96], [540, 124], [512, 146], [802, 66], [824, 94], [802, 124], [900, 108], [940, 132], [1116, 80], [1138, 108], [1116, 140], [30, 146], [650, 150], [702, 140]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="9" height="11" rx="1.5" />)}</g>}
  </svg>
);
