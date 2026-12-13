import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { WidgetSize } from '../../core';
import { SiteIcon } from '../recent-widget/site-icon';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';

/**
 * The Top Sites Widget: the sites visited most, as the browser's own new tab
 * page lists them, each a tile with its icon and name. At M a row holds at
 * most 6 tiles, so 10 sites show as 6 and 4; at S and L rows fill the width.
 * As many rows as fit show; the rest are left out. Like the Clock it has no surface, so under the
 * Search Widget it reads as part of it. It asks for the sites when it appears
 * and whenever the tab is shown again. Tiles are plain anchors, so they open
 * like any browser link.
 */
@Component({
  selector: 'webos-top-sites-widget',
  imports: [SiteIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.size-m]': "size() === 'M'", '(document:visibilitychange)': 'refreshWhenShown()' },
  template: `
    @if (topSites(); as sites) {
      @if (sites.length) {
        <ul [attr.aria-label]="webos.widgetName('top-sites')">
          @for (site of sites; track site.url) {
            <li>
              <a class="site" [href]="site.url" [title]="site.title + '\\n' + site.site">
                <span class="tile"><webos-site-icon class="icon" [page]="site" /></span>
                <span class="name">{{ site.title }}</span>
              </a>
            </li>
          }
        </ul>
      } @else {
        <p class="empty">{{ t().empty }}</p>
      }
    }
  `,
  styleUrl: './top-sites-widget.css',
})
export class TopSitesWidget {
  readonly size = input.required<WidgetSize>();
  protected readonly webos = inject(WebOSCore);
  protected readonly topSites = this.webos.read((core) => core.topSites.sites());
  protected readonly t = localized({
    en: { empty: 'The sites you visit most will show up here.' },
    de: { empty: 'Hier erscheinen die Seiten, die du am häufigsten besuchst.' },
  });

  constructor() {
    this.refresh();
  }

  /** A tab kept open shows the browser's latest, once it is shown again. */
  protected refreshWhenShown(): void {
    if (document.visibilityState === 'visible') this.refresh();
  }

  private refresh(): void {
    this.webos.send((core) => core.topSites.refresh());
  }
}
