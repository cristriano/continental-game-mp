export function RoundBanner({ round }) {
  const pills=[];
  for (let i=0;i<round.trios;i++) pills.push("trio");
  for (let i=0;i<round.seqs;i++) pills.push("seq");
  return (
    <div className="roundBanner">
      <div><div className="tinyTitle">RODADA</div><div className="roundTitle">{round.label}</div></div>
      <div className="goal"><div>{pills.map((type,i)=><span className={`pill ${type}`} key={i}>{type === "trio" ? "Trio" : "Seq"}</span>)}</div><small>{round.goalPT}</small></div>
      <div className="roundCards"><strong>{round.cards}</strong><span>cartas</span></div>
    </div>
  );
}
