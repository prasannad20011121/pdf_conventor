import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, TOOLS } from '../tools/registry';
import { CATEGORY_COLORS, TOOL_ICONS } from '../tools/icons';

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <span className="hero__pill">✦ 100% free · no sign-up · your files stay private</span>
        <h1>
          Every tool you need to work with <span className="hero__accent">PDFs</span>
        </h1>
        <p>
          Merge, split, rotate, convert and more. Tools marked{' '}
          <span className="badge badge--browser">in your browser</span> process files right on
          your device — nothing is ever uploaded.
        </p>
      </section>

      {CATEGORIES.map((category) => {
        const tools = TOOLS.filter((tool) => tool.category === category);
        if (tools.length === 0) return null;
        const style = { '--cat': CATEGORY_COLORS[category] } as CSSProperties;
        return (
          <section key={category} className="category" style={style}>
            <h2>{category}</h2>
            <div className="grid">
              {tools.map((tool) => {
                const icon = <span className="card__icon">{TOOL_ICONS[tool.id] ?? '📄'}</span>;
                return tool.comingSoon ? (
                  <div key={tool.id} className="card card--disabled">
                    {icon}
                    <h3>{tool.name}</h3>
                    <p>{tool.description}</p>
                    <span className="badge badge--soon">Coming soon</span>
                  </div>
                ) : (
                  <Link key={tool.id} to={`/tool/${tool.id}`} className="card">
                    {icon}
                    <h3>{tool.name}</h3>
                    <p>{tool.description}</p>
                    <span className={`badge badge--${tool.tier}`}>
                      {tool.tier === 'browser' ? 'in your browser' : 'on our server'}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
