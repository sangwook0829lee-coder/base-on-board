import { KBO_TEAMS } from './gameData';

export interface KboTeamInfo {
  name: (typeof KBO_TEAMS)[number];
  slug: string;
  abbr: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  logoPath: string;
}

export const KBO_TEAM_INFO_LIST: KboTeamInfo[] = [
  {
    name: 'LG TWINS',
    slug: 'lg',
    abbr: 'LG',
    primaryColor: '#C30452',
    secondaryColor: '#111111',
    textColor: '#FFFFFF',
    logoPath: '/logos/lg.svg',
  },
  {
    name: '두산 BEARS',
    slug: 'doosan',
    abbr: '두산',
    primaryColor: '#131230',
    secondaryColor: '#ED1C24',
    textColor: '#FFFFFF',
    logoPath: '/logos/doosan.svg',
  },
  {
    name: '기아 TIGERS',
    slug: 'kia',
    abbr: 'KIA',
    primaryColor: '#EA0029',
    secondaryColor: '#06141F',
    textColor: '#FFFFFF',
    logoPath: '/logos/kia.svg',
  },
  {
    name: '롯데 GIANTS',
    slug: 'lotte',
    abbr: '롯데',
    primaryColor: '#041E42',
    secondaryColor: '#D00F31',
    textColor: '#FFFFFF',
    logoPath: '/logos/lotte.svg',
  },
  {
    name: 'SSG LANDERS',
    slug: 'ssg',
    abbr: 'SSG',
    primaryColor: '#CE0E2D',
    secondaryColor: '#FFB81C',
    textColor: '#FFFFFF',
    logoPath: '/logos/ssg.svg',
  },
  {
    name: 'NC DINOS',
    slug: 'nc',
    abbr: 'NC',
    primaryColor: '#315288',
    secondaryColor: '#C7A052',
    textColor: '#FFFFFF',
    logoPath: '/logos/nc.svg',
  },
  {
    name: '한화 EAGLES',
    slug: 'hanwha',
    abbr: '한화',
    primaryColor: '#FF6600',
    secondaryColor: '#07111F',
    textColor: '#FFFFFF',
    logoPath: '/logos/hanwha.svg',
  },
  {
    name: '삼성 LIONS',
    slug: 'samsung',
    abbr: '삼성',
    primaryColor: '#074CA1',
    secondaryColor: '#C0C0C0',
    textColor: '#FFFFFF',
    logoPath: '/logos/samsung.svg',
  },
  {
    name: 'KT WIZ',
    slug: 'kt',
    abbr: 'KT',
    primaryColor: '#222222',
    secondaryColor: '#EB1C24',
    textColor: '#FFFFFF',
    logoPath: '/logos/kt.svg',
  },
  {
    name: '키움 HEROES',
    slug: 'kiwoom',
    abbr: '키움',
    primaryColor: '#570514',
    secondaryColor: '#C49A6C',
    textColor: '#FFFFFF',
    logoPath: '/logos/kiwoom.svg',
  },
];

export const KBO_TEAM_MAP: Record<string, KboTeamInfo> = Object.fromEntries(
  KBO_TEAM_INFO_LIST.map((t) => [t.name, t])
);

export function getKboTeamInfo(teamName: string): KboTeamInfo {
  return (
    KBO_TEAM_MAP[teamName] ?? {
      name: 'LG TWINS',
      slug: 'default',
      abbr: teamName.slice(0, 2).toUpperCase(),
      primaryColor: '#0f2942',
      secondaryColor: '#15803d',
      textColor: '#FFFFFF',
      logoPath: '',
    }
  );
}
