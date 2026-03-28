"use client";
import { useEffect, useState, useRef } from "react";
import { SITE_CONFIG } from "../config"; // Kendi ayar dosyanın yolunu unutma

type DiscordPrimaryGuild = {
  badge: string;
  identity_guild_id: string;
  tag: string;
};

type DiscordUser = {
  avatar?: string;
  id: string;
  username: string;
  discriminator: string;
  global_name?: string;
  public_flags?: number;
  premium_type?: number;
  primary_guild?: DiscordPrimaryGuild;
};

type DiscordActivity = {
  type: number;
  name?: string;
  state?: string;
  details?: string;
  assets?: { large_image?: string; small_image?: string; large_text?: string; small_text?: string };
  emoji?: { animated?: boolean; id?: string; name?: string };
};

type DiscordData = {
  discord_user?: DiscordUser;
  discord_status?: string;
  activities?: DiscordActivity[];
};

const getBadges = (flags: number) => {
  const badges: string[] = [];
  if (flags & 1) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/discordstaff.svg");
  if (flags & 2) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/discordpartner.svg");
  if (flags & 4) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad-events.svg");
  if (flags & 64) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad-bravery.svg");
  if (flags & 128) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquadbrilliance.svg");
  if (flags & 256) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad-balance.svg");
  if (flags & 512) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/earlysupporter.svg");
  if (flags & 131072) badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/activedeveloper.svg");
  return badges;
};

const getGuildBadgeUrl = (guild: DiscordPrimaryGuild | undefined) => {
  if (!guild?.identity_guild_id || !guild?.badge) return null;
  // Lanyard'da gelen primary_guild bilgisine dayanarak clan badge icon URL'i
  return `https://cdn.discordapp.com/clan-badges/${guild.identity_guild_id}/${guild.badge}.png`;
};

const getGuildIconUrl = (guild: DiscordPrimaryGuild | undefined) => {
  // primary_guild objesi clan-badge için yeterli; varsa default formatı dön
  if (!guild?.identity_guild_id) return null;
  return `https://cdn.discordapp.com/icons/${guild.identity_guild_id}/${guild.badge}.png`;
};

const getProfileBadges = (user: DiscordUser | undefined) => {
  const badges: string[] = [];
  if (!user) return badges;
  badges.push(...getBadges(user.public_flags || 0));
  if (user.premium_type) {
    badges.push("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/discordnitro.svg");
  }
  return badges;
};

const getActivityAssetUrl = (activity: DiscordActivity): string | null => {
  const image = activity.assets?.large_image || activity.assets?.small_image;
  if (!image) return null;

  if (image.startsWith("spotify:")) {
    return `https://i.scdn.co/image/${image.replace("spotify:", "")}`;
  }

  if (image.startsWith("external:")) {
    return image.replace("external:", "");
  }

  if (activity.emoji?.id) {
    const ext = activity.emoji.animated ? "gif" : "png";
    return `https://cdn.discordapp.com/emojis/${activity.emoji.id}.${ext}`;
  }

  return null;
};

const getCurrentActivity = (activities: DiscordActivity[] | undefined) => {
  if (!activities || !activities.length) return { title: "Offline", subtitle: "Şu an etkinlik yok", icon: "https://cdn-icons-png.flaticon.com/512/1077/1077023.png" };

  const spotify = activities.find((a) => a.type === 2 && a.name === "Spotify");
  if (spotify) {
    return {
      title: "Listening to",
      subtitle: `${spotify.details || spotify.assets?.large_text || "Bilmiyorum"} • ${spotify.state || "Bilinmiyor"}`,
      icon: getActivityAssetUrl(spotify) || "https://logos-world.net/wp-content/uploads/2020/11/Spotify-Logo.png",
    };
  }

  const custom = activities.find((a) => a.type === 4 && a.name === "Custom Status");
  if (custom) {
    return {
      title: custom.state ? "Custom Status" : custom.name || "Custom Status",
      subtitle: custom.state || custom.emoji?.name || "Özel durum",
      icon: getActivityAssetUrl(custom) || "https://cdn-icons-png.flaticon.com/512/1077/1077046.png",
    };
  }

  const playing = activities.find((a) => a.type === 0 && a.name);
  if (playing) {
    return {
      title: "Playing",
      subtitle: playing.state || playing.details || playing.name || "Oynuyor",
      icon: getActivityAssetUrl(playing) || "https://cdn-icons-png.flaticon.com/512/702/702797.png",
    };
  }

  const first = activities[0];
  return {
    title: first.name || "Aktif değil",
    subtitle: first.state || first.details || "Etkinlik algılanamadı",
    icon: getActivityAssetUrl(first) || "https://cdn-icons-png.flaticon.com/512/1077/1077023.png",
  };
};

export default function Home() {
  const [discordData, setDiscordData] = useState<DiscordData | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const fetchDiscord = async () => {
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${SITE_CONFIG.discordId}`);
        const data = await res.json();
        if (data.success) setDiscordData(data.data);
      } catch (err) {
        console.error("Discord verisi çekilemedi:", err);
      }
    };

    fetchDiscord();
    const interval = setInterval(fetchDiscord, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = () => {
    setIsStarted(true);
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play();
    }
  };

  const getAvatarUrl = (user: DiscordUser | undefined, size = 512) => {
    if (!user?.avatar) return `https://cdn.discordapp.com/embed/avatars/0.png`;
    const isAnimated = user.avatar.startsWith("a_");
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${isAnimated ? "gif" : "png"}?size=${size}`;
  };

  return (
    <main className="relative w-screen h-screen flex flex-col items-center justify-center font-sans">
      
      {/* Giriş Ekranı */}
      {!isStarted && (
        <div 
          onClick={handleStart}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl cursor-pointer"
        >
          <p className="text-white/60 text-lg tracking-[0.3em] font-medium animate-pulse">
            [ tıkla ]
          </p>
        </div>
      )}

      {/* Arka Plan */}
      <div className="absolute inset-0 z-[-1] overflow-hidden bg-black">
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          className="w-full h-full object-cover opacity-30 scale-105 blur-sm"
        >
          <source src={SITE_CONFIG.videoBackground} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* İçerik Kutusu (Tüm her şeyin ortalandığı yer) */}
      <div className={`z-10 flex flex-col items-center w-full max-w-[400px] px-6 transition-all duration-1000 ${isStarted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        
        {/* Ana Profil Resmi */}
        <div className="relative mb-2 p-1 rounded-full avatar-frame">
          <img
            src={getAvatarUrl(discordData?.discord_user)}
            alt="Main Avatar"
            className="w-[160px] h-[160px] rounded-full object-cover border border-white/20"
          />
        </div>

        {/* İsim */}
        <h1 className="text-[34px] font-black text-rainbow tracking-tight mb-1">
          {discordData?.discord_user?.global_name || discordData?.discord_user?.username || "Warxy"}
        </h1>

        {/* Sunucu Tagı ve Profil Rozetleri */}
        <div className="flex flex-col items-center gap-2 mb-4">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {/* Kullanıcı etiketi kaldırıldı */}
          </div>
        </div>

        {/* Konum Badge */}
        <div className="flex items-center justify-center w-full max-w-[400px] mx-auto px-3 py-1 bg-white/5 border border-white/10 rounded-full text-sm text-white/60 font-medium mb-4">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          Türkiye
        </div>

        {/* Discord Lanyard Kartı (Guns.lol tarzı özel kutu) */}
        {discordData && (
          <div className="w-full bg-[#0a0a0a]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-3 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  src={getAvatarUrl(discordData.discord_user, 128)}
                  className="w-14 h-14 rounded-full object-cover"
                  alt="mini avatar"
                />
                <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full ring-2 ring-[#0a0a0a] overflow-hidden">
                  {discordData.discord_status === 'online' && (
                    <div className="w-full h-full rounded-full bg-green-500" />
                  )}
                  {discordData.discord_status === 'idle' && (
                    <div className="relative w-full h-full rounded-full bg-yellow-500">
                      <div className="absolute inset-y-0 left-0 m-auto w-3 h-3 rounded-full bg-[#0a0a0a]" />
                    </div>
                  )}
                  {discordData.discord_status === 'dnd' && (
                    <div className="relative w-full h-full rounded-full bg-red-500">
                      <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-3/5 h-1 rounded-full bg-[#0a0a0a]" />
                    </div>
                  )}
                  {discordData.discord_status !== 'online' && discordData.discord_status !== 'idle' && discordData.discord_status !== 'dnd' && (
                    <div className="w-full h-full rounded-full bg-gray-500" />
                  )}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[18px] font-semibold text-white/90 truncate">
                    {discordData?.discord_user?.username || 'Kullanıcı'}
                  </span>
                  {discordData?.discord_user?.primary_guild && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full border border-[#7c6fff] bg-[#1f2b4b] text-[11px] text-[#d0d8ff]">
                      <img
                        src={`https://cdn.discordapp.com/clan-badges/${discordData.discord_user.primary_guild.identity_guild_id}/${discordData.discord_user.primary_guild.badge}.png`}
                        alt="Guild Badge"
                        className="w-4 h-4 rounded-sm"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                      />
                      {discordData.discord_user.primary_guild.tag || 'ELR'}
                    </span>
                  )}
                  {getProfileBadges(discordData?.discord_user).map((badge, i) => (
                    <img
                      key={i}
                      src={badge}
                      alt="Badge"
                      className="w-4 h-4 rounded-sm"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  ))}
                </div>
                <p className="text-[13.5px] leading-[1.2] text-white/70">
                  <span className="font-semibold text-white/90">{getCurrentActivity(discordData.activities).title}</span>
                  <span className="text-white/50"> {getCurrentActivity(discordData.activities).subtitle}</span>
                </p>
              </div>

              <div className="shrink-0">
                <img
                  src={getCurrentActivity(discordData.activities).icon}
                  alt="activity icon"
                  className="w-16 h-16 rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {/* İkonlar (Discord / EC) */}
        <div className="flex items-center gap-5 mt-6">
          <a href="https://discord.com/users/841643897465077760" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
            <svg width="24" height="24" fill="currentColor" viewBox="0 0 127.14 96.36">
              <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.31,60,73.31,53s5-12.74,11.43-12.74S96.33,46,96.22,53,91.08,65.69,84.69,65.69Z"/>
            </svg>
          </a>
          <a href="https://discord.gg/eternalscp" target="_blank" rel="noopener noreferrer" className="opacity-40 hover:opacity-100 transition-all duration-300 hover:scale-110">
            <img 
              src="/EC.png" 
              alt="EC Logo" 
              className="h-8 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]"
            />
          </a>
        </div>

      </div>

      {/* Sol Alt Köşe Göz İkonu */}
      <div className="absolute bottom-5 left-6 flex items-center gap-2 text-white/30 text-xs font-medium">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
        140
      </div>

    </main>
  );
}