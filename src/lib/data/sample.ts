"use client";

import type { History, HistoryColumns } from "./store";

/**
 * A sample listening history, generated in the browser from a fixed seed.
 * Artist, album and song names are well-known music, used as placeholders so the
 * dashboard reads like a real one. Everything else is synthetic: play counts,
 * timestamps, durations, skips and shuffle. No cover art, audio or lyrics, and
 * nothing here comes from a real person's export. It exists so the site can be
 * tried before Spotify has sent your own data.
 */

// artist | album | songs, separated by ";"
const CATALOG = `
Taylor Swift | 1989 | Welcome to New York; Blank Space; Style; Out of the Woods; Shake It Off; Bad Blood; Wildest Dreams; Clean
Taylor Swift | folklore | the 1; cardigan; exile; my tears ricochet; mirrorball; august; betty
Taylor Swift | Midnights | Lavender Haze; Maroon; Anti-Hero; Midnight Rain; Karma
The Weeknd | After Hours | Alone Again; Too Late; Hardest to Love; Heartless; Blinding Lights; In Your Eyes; Save Your Tears; After Hours
The Weeknd | Starboy | Starboy; Party Monster; Reminder; False Alarm; I Feel It Coming
Billie Eilish | WHEN WE ALL FALL ASLEEP, WHERE DO WE GO? | bad guy; xanny; you should see me in a crown; all the good girls go to hell; wish you were gay; when the party's over; bury a friend; ilomilo
Billie Eilish | HIT ME HARD AND SOFT | SKINNY; LUNCH; CHIHIRO; BIRDS OF A FEATHER; WILDFLOWER; THE GREATEST; L'AMOUR DE MA VIE; BLUE
Kendrick Lamar | DAMN. | DNA.; YAH.; ELEMENT.; LOYALTY.; HUMBLE.; LOVE.; XXX.; FEAR.; DUCKWORTH.
Kendrick Lamar | good kid, m.A.A.d city | Backstreet Freestyle; Poetic Justice; good kid; m.A.A.d city; Swimming Pools (Drank); Money Trees
Arctic Monkeys | AM | Do I Wanna Know?; R U Mine?; One for the Road; Arabella; I Want It All; No. 1 Party Anthem; Mad Sounds; Fireside; Snap Out of It; Knee Socks; I Wanna Be Yours
Arctic Monkeys | Whatever People Say I Am, That's What I'm Not | The View from the Afternoon; I Bet You Look Good on the Dancefloor; Fake Tales of San Francisco; Mardy Bum; When the Sun Goes Down; A Certain Romance
Radiohead | OK Computer | Airbag; Paranoid Android; Subterranean Homesick Alien; Exit Music (For a Film); Let Down; Karma Police; No Surprises; Lucky; The Tourist
Radiohead | In Rainbows | 15 Step; Bodysnatchers; Nude; Weird Fishes/Arpeggi; All I Need; Reckoner; House of Cards; Jigsaw Falling into Place; Videotape
Daft Punk | Random Access Memories | Give Life Back to Music; The Game of Love; Giorgio by Moroder; Instant Crush; Lose Yourself to Dance; Get Lucky; Doin' it Right; Contact
Daft Punk | Discovery | One More Time; Aerodynamic; Digital Love; Harder, Better, Faster, Stronger; Something About Us; Voyager; Face to Face
Fleetwood Mac | Rumours | Second Hand News; Dreams; Never Going Back Again; Don't Stop; Go Your Own Way; Songbird; The Chain; You Make Loving Fun; Gold Dust Woman
Beyoncé | Lemonade | Pray You Catch Me; Hold Up; Don't Hurt Yourself; Sorry; 6 Inch; Daddy Lessons; Love Drought; Sandcastles; Formation
Beyoncé | RENAISSANCE | I'M THAT GIRL; COZY; ALIEN SUPERSTAR; CUFF IT; BREAK MY SOUL; VIRGO'S GROOVE; SUMMER RENAISSANCE
Frank Ocean | Blonde | Nikes; Ivy; Pink + White; Solo; Self Control; Nights; White Ferrari; Seigfried; Godspeed
Frank Ocean | channel ORANGE | Thinkin Bout You; Sweet Life; Super Rich Kids; Pyramids; Lost; Forrest Gump; Bad Religion
Dua Lipa | Future Nostalgia | Future Nostalgia; Don't Start Now; Cool; Physical; Levitating; Pretty Please; Hallucinate; Break My Heart; Love Again
Harry Styles | Fine Line | Golden; Watermelon Sugar; Adore You; Lights Up; Cherry; Falling; Canyon Moon; Treat People with Kindness; Fine Line
Harry Styles | Harry's House | Music for a Sushi Restaurant; Late Night Talking; Grapejuice; As It Was; Daylight; Matilda; Satellite; Love of My Life
Tame Impala | Currents | Let It Happen; Nangs; The Moment; Yes I'm Changing; Eventually; The Less I Know the Better; Past Life; 'Cause I'm a Man; New Person, Same Old Mistakes
Lana Del Rey | Born to Die | Born to Die; Off to the Races; Blue Jeans; Video Games; Diet Mountain Dew; National Anthem; Dark Paradise; Summertime Sadness
Lana Del Rey | Ultraviolence | Cruel World; Ultraviolence; Shades of Cool; Brooklyn Baby; West Coast; Sad Girl; Pretty When You Cry; Old Money
SZA | SOS | SOS; Kill Bill; Seek & Destroy; Low; Love Language; Blind; Snooze; Nobody Gets Me; Good Days
SZA | Ctrl | Supermodel; Love Galore; Doves in the Wind; Drew Barrymore; Prom; The Weekend; Garden (Say It Like Dat); Broken Clocks
Bad Bunny | Un Verano Sin Ti | Moscow Mule; Después de la Playa; Me Porto Bonito; Tití Me Preguntó; Ojitos Lindos; Neverita; Party; Efecto
Coldplay | A Rush of Blood to the Head | Politik; In My Place; God Put a Smile upon Your Face; The Scientist; Clocks; Daylight; Warning Sign; Amsterdam
Coldplay | Parachutes | Don't Panic; Shiver; Spies; Sparks; Yellow; Trouble; Parachutes; Everything's Not Lost
Queen | A Night at the Opera | Death on Two Legs; Lazing on a Sunday Afternoon; I'm in Love with My Car; You're My Best Friend; '39; Love of My Life; Bohemian Rhapsody
The Beatles | Abbey Road | Come Together; Something; Maxwell's Silver Hammer; Oh! Darling; Octopus's Garden; I Want You (She's So Heavy); Here Comes the Sun; Because; Golden Slumbers
The Beatles | Revolver | Taxman; Eleanor Rigby; I'm Only Sleeping; Here, There and Everywhere; Yellow Submarine; Good Day Sunshine; Got to Get You into My Life; Tomorrow Never Knows
David Bowie | The Rise and Fall of Ziggy Stardust and the Spiders from Mars | Five Years; Soul Love; Moonage Daydream; Starman; Lady Stardust; Ziggy Stardust; Suffragette City; Rock 'n' Roll Suicide
Prince | Purple Rain | Let's Go Crazy; Take Me with U; The Beautiful Ones; Computer Blue; When Doves Cry; I Would Die 4 U; Baby I'm a Star; Purple Rain
Nirvana | Nevermind | Smells Like Teen Spirit; In Bloom; Come as You Are; Breed; Lithium; Polly; Drain You; Lounge Act; On a Plain; Something in the Way
Amy Winehouse | Back to Black | Rehab; You Know I'm No Good; Me & Mr Jones; Just Friends; Back to Black; Love Is a Losing Game; Tears Dry on Their Own; Wake Up Alone
Adele | 21 | Rolling in the Deep; Rumour Has It; Turning Tables; Don't You Remember; Set Fire to the Rain; He Won't Go; Take It All; Someone Like You
Olivia Rodrigo | SOUR | brutal; traitor; drivers license; deja vu; good 4 u; enough for you; happier; jealousy, jealousy; favorite crime; hope ur ok
Phoebe Bridgers | Punisher | Garden Song; Kyoto; Punisher; Halloween; Chinese Satellite; Moon Song; Savior Complex; I Know the End
Mitski | Be the Cowboy | Geyser; Why Didn't You Stop Me?; Old Friend; A Pearl; Lonesome Love; Nobody; Washing Machine Heart; Two Slow Dancers
Kraftwerk | Computer World | Computer World; Pocket Calculator; Numbers; Computer Love; Home Computer; It's More Fun to Compute
Massive Attack | Mezzanine | Angel; Risingson; Teardrop; Inertia Creeps; Exchange; Dissolved Girl; Man Next Door; Black Milk; Mezzanine; Group Four
Bon Iver | For Emma, Forever Ago | Flume; Lump Sum; Skinny Love; The Wolves (Act I and II); Blindsided; Creature Fear; For Emma; re: Stacks
Kate Bush | Hounds of Love | Running Up That Hill (A Deal with God); Hounds of Love; The Big Sky; Mother Stands for Comfort; Cloudbusting; And Dream of Sheep
Stevie Wonder | Songs in the Key of Life | Love's in Need of Love Today; Village Ghetto Land; Sir Duke; I Wish; Knocks Me Off My Feet; Pastime Paradise; Isn't She Lovely; As
Marvin Gaye | What's Going On | What's Going On; What's Happening Brother; Save the Children; God Is Love; Mercy Mercy Me (The Ecology); Right On; Wholy Holy; Inner City Blues (Make Me Wanna Holler)
Miles Davis | Kind of Blue | So What; Freddie Freeloader; Blue in Green; All Blues; Flamenco Sketches
Rosalía | MOTOMAMI | SAOKO; CANDY; LA FAMA; BULERÍAS; HENTAI; BIZCOCHITO; DELIRIO DE GRANDEZA; SAKURA
Peter Fox | Stadtaffe | Alles neu; Haus am See; Schwarz zu blau; Lok auf 2 Beinen
Doja Cat | Planet Her | Woman; Need to Know; Kiss Me More; You Right; Get Into It (Yuh); Love to Dream
Ed Sheeran | ÷ | Eraser; Castle on the Hill; Dive; Shape of You; Perfect; Galway Girl; Happier; New Man; Supermarket Flowers
Gorillaz | Demon Days | Last Living Souls; Kids with Guns; O Green World; Dirty Harry; Feel Good Inc.; El Mañana; Every Planet We Reach Is Dead; DARE; Demon Days
LCD Soundsystem | Sound of Silver | Get Innocuous!; Time to Get Away; North American Scum; Someone Great; All My Friends; Us v Them; Watch the Tapes; New York, I Love You but You're Bringing Me Down
The Strokes | Is This It | Is This It; The Modern Age; Soma; Barely Legal; Someday; Alone, Together; Last Nite; Hard to Explain; Trying Your Luck; Take It or Leave It
Florence + the Machine | Lungs | Dog Days Are Over; Rabbit Heart (Raise It Up); I'm Not Calling You a Liar; Howl; Kiss with a Fist; Drumming Song; Cosmic Love; You've Got the Love
Lorde | Melodrama | Green Light; Sober; Homemade Dynamite; The Louvre; Liability; Hard Feelings/Loveless; Writer in the Dark; Supercut; Perfect Places
Lorde | Pure Heroine | Tennis Court; 400 Lux; Royals; Ribs; Buzzcut Season; Team; Glory and Gore; A World Alone
Hozier | Hozier | Take Me to Church; Angel of Small Death and the Codeine Scene; Jackie and Wilson; Someone New; From Eden; Work Song; Like Real People Do; Cherry Wine
Childish Gambino | "Awaken, My Love!" | Me and Your Mama; Have Some Love; Boogieman; Zombies; Redbone; Terrified; Baby Boy; Stand Tall
Lauryn Hill | The Miseducation of Lauryn Hill | Lost Ones; Ex-Factor; To Zion; Doo Wop (That Thing); Superstar; Final Hour; When It Hurts So Bad; Everything Is Everything
Bob Marley & The Wailers | Exodus | Natural Mystic; So Much Things to Say; Guiltiness; The Heathen; Exodus; Jamming; Waiting in Vain; Turn Your Lights Down Low; Three Little Birds; One Love/People Get Ready
Pink Floyd | The Dark Side of the Moon | Speak to Me; Breathe (In the Air); On the Run; Time; The Great Gig in the Sky; Money; Us and Them; Any Colour You Like; Brain Damage; Eclipse
Led Zeppelin | Led Zeppelin IV | Black Dog; Rock and Roll; The Battle of Evermore; Stairway to Heaven; Misty Mountain Hop; Four Sticks; Going to California; When the Levee Breaks
ABBA | Arrival | When I Kissed the Teacher; Dancing Queen; My Love, My Life; Dum Dum Diddle; Knowing Me, Knowing You; Money, Money, Money; That's Me; Why Did It Have to Be Me; Tiger; Arrival
Bruno Mars | 24K Magic | 24K Magic; Chunky; Perm; That's What I Like; Versace on the Floor; Straight Up & Down; Calling All My Lovelies; Finesse; Too Good to Say Goodbye
Kacey Musgraves | Golden Hour | Slow Burn; Lonely Weekend; Butterflies; Oh, What a World; Mother; Love Is a Wild Thing; Space Cowboy; Happy & Sad; Velvet Elvis; Wonder Woman; High Horse; Rainbow
Vampire Weekend | Vampire Weekend | Mansard Roof; Oxford Comma; A-Punk; Cape Cod Kwassa Kwassa; M79; Campus; Bryn; One (Blake's Got a New Face); I Stand Corrected; Walcott
The xx | xx | Intro; VCR; Crystalised; Islands; Heart Skipped a Beat; Fantasy; Shelter; Basic Space; Infinity; Night Time; Stars
Jamie xx | In Colour | Gosh; Sleep Sound; SeeSaw; Obvs; Stranger in a Room; Hold Tight; Loud Places; I Know There's Gonna Be (Good Times); The Rest Is Noise
Aphex Twin | Selected Ambient Works 85–92 | Xtal; Tha; Pulsewidth; Ageispolis; i; Green Calx; Heliosphan; We Are the Music Makers; Schottkey 7th Path; Ptolemy
Khruangbin | Con Todo El Mundo | Cómo Me Quieres; Lady and Man; Maria También; August 10; Evan Finds the Third Room; Shades of Man; Rules; Friday Morning; Two Fish and an Elephant; A Hymn
Rammstein | Mutter | Mein Herz brennt; Links 2-3-4; Sonne; Ich will; Feuer frei!; Mutter; Spieluhr; Zwitter; Adios; Nebel
`;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Song {
  uri: string;
  title: string;
  album: string;
  ms: number;
  weight: number;
}

interface Artist {
  name: string;
  songs: Song[];
  weight: number;
  /** active between these day indices: tastes change over the years */
  from: number;
  to: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function makeSampleHistory(): History {
  const rnd = mulberry32(2018);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];

  const start = new Date(Date.UTC(2023, 2, 14));
  const end = new Date(Date.UTC(2026, 10, 30));
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);

  // Artists from the catalog in a seeded order, with Zipf-like popularity
  const byArtist = new Map<string, { album: string; titles: string[] }[]>();
  for (const line of CATALOG.trim().split("\n")) {
    const [name, album, list] = line.split(" | ");
    const albums = byArtist.get(name) ?? [];
    albums.push({ album, titles: list.split("; ") });
    byArtist.set(name, albums);
  }
  const order = [...byArtist.keys()]
    .map((name) => ({ name, key: rnd() }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.name);
  let songId = 0;
  const artists: Artist[] = order.map((name, rank) => {
    const songs: Song[] = [];
    for (const { album, titles } of byArtist.get(name)!) {
      titles.forEach((title, t) => {
        songs.push({
          uri: `spotify:track:sample${String(songId++).padStart(16, "0")}`,
          title,
          album,
          ms: Math.round((140 + rnd() * 140) * 1000),
          // a few songs of each album get most of the plays, some are barely played at all
          weight: (rnd() < 0.3 ? 0.012 : 1) / Math.pow(1 + rnd() * titles.length, 0.9),
        });
      });
    }
    const from = rank < 15 ? 0 : Math.floor(rnd() * days * 0.9);
    const to = Math.min(days, from + Math.floor(days * (0.3 + rnd() * 0.9)));
    return { name, songs, weight: 1 / Math.pow(rank + 1, 0.75), from, to };
  });

  const choose = <T extends { weight: number }>(xs: T[]): T => {
    const total = xs.reduce((s, x) => s + x.weight, 0);
    let r = rnd() * total;
    for (const x of xs) if ((r -= x.weight) <= 0) return x;
    return xs[xs.length - 1];
  };

  // Hours people tend to listen: commute, afternoon, evening
  const HOUR_WEIGHTS = [1, 0.5, 0.2, 0.1, 0.1, 0.3, 1.2, 3, 3.2, 2, 1.5, 1.6, 2, 1.8, 1.7, 2, 2.4, 3, 3.2, 3, 2.8, 2.6, 2, 1.4];
  const hours = HOUR_WEIGHTS.map((weight, hour) => ({ hour, weight }));

  const cols: HistoryColumns = { ts: [], ms: [], track: [], artist: [], album: [], uri: [], shuffle: [], skipped: [] };

  for (let d = 0; d < days; d++) {
    const day = new Date(start.getTime() + d * 86_400_000);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const sessions = Math.floor(rnd() * (weekend ? 4 : 3)) + (rnd() < 0.85 ? 1 : 0);
    const active = artists.filter((a) => d >= a.from && d <= a.to);
    if (active.length === 0) continue;

    for (let s = 0; s < sessions; s++) {
      const shuffle = rnd() < 0.45;
      let t = new Date(day);
      t.setUTCHours(choose(hours).hour, Math.floor(rnd() * 60), Math.floor(rnd() * 60));
      const length = 4 + Math.floor(rnd() * 18);
      // A session sticks to a few artists
      const mood = Array.from({ length: 3 }, () => pick(active));

      for (let i = 0; i < length; i++) {
        const artist = rnd() < 0.6 ? pick(mood) : choose(active);
        const song = choose(artist.songs);
        const skipped = rnd() < (shuffle ? 0.22 : 0.12);
        const ms = skipped ? Math.floor(2000 + rnd() * 25000) : rnd() < 0.9 ? song.ms : Math.floor(song.ms * (0.4 + rnd() * 0.5));

        cols.ts.push(
          `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`,
        );
        cols.ms.push(ms);
        cols.track.push(song.title);
        cols.artist.push(artist.name);
        cols.album.push(song.album);
        cols.uri.push(song.uri);
        cols.shuffle.push(shuffle ? 1 : 0);
        cols.skipped.push(skipped ? 1 : 0);
        t = new Date(t.getTime() + ms + 500);
      }
    }
  }

  return { source: "sample", importedAt: new Date().toISOString(), columns: cols };
}
