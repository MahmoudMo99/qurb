import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowUpLeft } from '@lucide/angular';

interface FooterNavLink {
  label: string;
  route: string;
}

interface FooterExternalLink {
  label: string;
  href: string;
}

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LucideArrowUpLeft],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  readonly currentYear = new Date().getFullYear();

  readonly quickLinks: readonly FooterNavLink[] = [
    { label: 'الرئيسية', route: '/home' },
    { label: 'القرآن الكريم', route: '/quran' },
    { label: 'وردي اليومي', route: '/daily-wird' },
    { label: 'مواقيت الصلاة', route: '/prayer-times' },
    { label: 'الأذكار', route: '/azkar' },
    { label: 'ختم القرآن', route: '/khatma' },
    { label: 'الأحاديث', route: '/hadith' },
    { label: 'التقويم الإسلامي', route: '/calendar' },
    { label: 'اتجاه القبلة', route: '/qibla' },
    { label: 'المفضلة', route: '/favorites' },
  ];

  readonly externalLinks: readonly FooterExternalLink[] = [
    {
      label: 'الموقع الشخصي',
      href: 'https://mahmoud-mohamed-portfolio.vercel.app',
    },
    {
      label: 'GitHub',
      href: 'https://github.com/MahmoudMo99',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/mahmoud-mo-mahmoud',
    },
  ];
}
