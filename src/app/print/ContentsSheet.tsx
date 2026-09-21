/**
 * Inhaltsverzeichnis: je Ordner eine A4-Seite. Links der Titelstreifen in
 * der Ordnerfarbe, oben links die Kennung, rechts die Rubriken — so viele
 * Zeilen, wie das Register Reiter hat (`chaptersOf`).
 */
import { readableOn } from '../../core/colors.ts';
import { chaptersOf } from '../../core/layout.ts';
import type { AppConfig, Folder } from '../../core/types.ts';

export default function ContentsSheet({ folders, config }: { folders: Folder[]; config: AppConfig }) {
  return (
    <>
      {folders.map((folder) => (
        <div key={folder.id} className="sheet contents-sheet" style={{ paddingLeft: config.contents.leftMargin }}>
          <div className="contents-title" style={{ width: config.contents.titleWidth }}>
            <span style={{ fontSize: config.contents.titleFontSize, color: folder.color }}>
              {folder.title}
            </span>
          </div>

          <div className="contents-rows">
            {chaptersOf(folder, config).map((chapter) => (
              <div key={chapter.number} className="contents-row">
                <span
                  className="contents-number"
                  style={{ width: config.contents.chapterNumberWidth, fontSize: config.contents.chapterFontSize }}
                >
                  {chapter.number}
                </span>
                <span className="contents-text" style={{ fontSize: config.contents.chapterFontSize }}>
                  {chapter.text}
                </span>
              </div>
            ))}
          </div>

          <div
            className="contents-index"
            style={{
              left: config.contents.leftMargin,
              width: config.contents.indexBoxWidth,
              height: config.contents.indexBoxHeight,
              background: folder.color,
              color: readableOn(folder.color),
              fontSize: config.contents.indexFontSize,
            }}
          >
            {folder.index}
          </div>
        </div>
      ))}
    </>
  );
}
