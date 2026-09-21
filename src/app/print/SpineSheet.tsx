/**
 * Rückenschilder auf A4. Die Seiteneinteilung kommt aus `core/layout.ts`,
 * hier wird nur gesetzt: eine Seite pro Bündel, Schnittmarken oben und
 * unten an jedem Schild.
 */
import { readableOn } from '../../core/colors.ts';
import { A4_PORTRAIT, paginateSpines } from '../../core/layout.ts';
import { folderTypeOf } from '../../core/model.ts';
import type { AppConfig, Folder } from '../../core/types.ts';

export default function SpineSheet({ folders, config }: { folders: Folder[]; config: AppConfig }) {
  const pages = paginateSpines(folders, config);

  return (
    <>
      {pages.map((page, pageIndex) => (
        <div
          key={pageIndex}
          className="sheet spine-sheet"
          style={{ padding: `${A4_PORTRAIT.margin}mm`, gap: `${A4_PORTRAIT.gap}mm` }}
        >
          {page.map((folder) => (
            <div key={folder.id} className="spine-slot">
              <span className="cut-mark" style={{ width: config.spine.cutMarkSize }} />
              <div
                className="spine"
                style={{ width: folderTypeOf(folder, config).width, height: config.spine.height }}
              >
                <div
                  className="spine-index"
                  style={{
                    height: config.spine.indexHeight,
                    background: folder.color,
                    color: readableOn(folder.color),
                    fontSize: config.spine.indexFontSize,
                  }}
                >
                  {folder.index}
                </div>
                <div className="spine-title" style={{ fontSize: config.spine.titleFontSize }}>
                  <span>{folder.title}</span>
                </div>
              </div>
              <span className="cut-mark" style={{ width: config.spine.cutMarkSize }} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
