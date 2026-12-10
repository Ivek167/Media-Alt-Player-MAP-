import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
invoke('set_ui_overlay', { full: true, hidden: false }).catch(() => {});
import './styles.css';
import bannerUrl from './banner.png';
import { open, save, message } from '@tauri-apps/plugin-dialog';
import { readDir, writeTextFile, stat } from '@tauri-apps/plugin-fs';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { init, command, setProperty, getProperty, observeProperties } from 'tauri-plugin-libmpv-api';

const appWindow = getCurrentWindow();
let duration = 0;
let isSeeking = false;
let currentState = {};
let currentFilePath = '';
let isDvdActive = false;
let playlist = [];
let mpvReady = false;
let extractedCoverUrl = null;
let lastCoverPath = '';
let idleTimer = null;

function resetIdleTimer() {
  const wasIdle = document.body.classList.contains('idle-ui');
  document.body.classList.remove('idle-ui');
  if (wasIdle) {
    invoke('set_ui_overlay', { full: false, hidden: false }).catch(() => {});
  }
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    const isVideo = document.body.classList.contains('playing-video');
    const isOverlay = document.body.classList.contains('overlay-open');
    if (isVideo && !isOverlay) {
      document.body.classList.add('idle-ui');
      invoke('set_ui_overlay', { full: false, hidden: true }).catch(() => {});
    }
  }, 4000);
}

const TRANSLATIONS = {
  en: {
    drop_text: '📥 Drop file, disc image or folder here',
    empty_prompt: 'Media Alt Player — Drag file/folder here or click File / Folder',
    save_info: '💾 Save Info (.txt)',
    video_stream: '🎬 VIDEO STREAM',
    audio_stream: '🎵 AUDIO STREAM',
    codec: 'Codec:',
    resolution: 'Resolution:',
    bitrate: 'Bitrate:',
    samplerate: 'Sample Rate:',
    channels: 'Channels:',
    playlist_title: '📑 Playlist',
    unknown_title: 'Unknown Title',
    unknown_artist: 'Unknown Artist',
    btn_file: '📄 File',
    btn_folder: '📁 Folder',
    btn_dvd_menu: '💿 DVD Menu',
    btn_list: '📑 List',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Default',
    sub_off: '💬 Subtitles: Off',
    btn_add_sub: '➕ Sub',
    theme_system: '🌓 System',
    theme_gray: '⬜ Light Gray',
    theme_darkblue: '🟦 Dark Blue (VS)',
    theme_black: '⬛ Black (VS)',
    msg_empty_folder: 'No supported media or disc files found in the selected folder.',
    msg_saved: 'Technical info successfully saved to .txt file!'
  },
  hr: {
    drop_text: '📥 Ispusti datoteku, sliku diska ili mapu ovdje',
    empty_prompt: 'Media Alt Player — Povuci datoteku/mapu ovdje ili klikni Datoteka / Mapa',
    save_info: '💾 Spremi Info (.txt)',
    video_stream: '🎬 VIDEO ZAPIS',
    audio_stream: '🎵 AUDIO ZAPIS',
    codec: 'Kodek:',
    resolution: 'Rezolucija:',
    bitrate: 'Bitrate:',
    samplerate: 'Frekvencija:',
    channels: 'Kanali:',
    playlist_title: '📑 Popis datoteka',
    unknown_title: 'Nepoznat naslov',
    unknown_artist: 'Nepoznat izvođač',
    btn_file: '📄 Datoteka',
    btn_folder: '📁 Mapa',
    btn_dvd_menu: '💿 DVD Meni',
    btn_list: '📑 Lista',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Zadano',
    sub_off: '💬 Titlovi: Isključeno',
    btn_add_sub: '➕ Titl',
    theme_system: '🌓 Sustav',
    theme_gray: '⬜ Svijetlo siva',
    theme_darkblue: '🟦 Tamno plava (VS)',
    theme_black: '⬛ Crna (VS)',
    msg_empty_folder: 'U odabranoj mapi nema podržanih medijskih datoteka.',
    msg_saved: 'Tehnički podaci su uspješno spremljeni u .txt datoteku!'
  },
  sl: {
    drop_text: '📥 Spustite datoteko, sliko diska ali mapo tukaj',
    empty_prompt: 'Media Alt Player — Povlecite datoteko/mapo sem ali kliknite Datoteka / Mapa',
    save_info: '💾 Shrani Info (.txt)',
    video_stream: '🎬 VIDEO TOK',
    audio_stream: '🎵 AVDIO TOK',
    codec: 'Kodek:',
    resolution: 'Ločljivost:',
    bitrate: 'Bitna hitrost:',
    samplerate: 'Frekvenca:',
    channels: 'Kanali:',
    playlist_title: '📑 Seznam predvajanja',
    unknown_title: 'Neznan naslov',
    unknown_artist: 'Neznan izvajalec',
    btn_file: '📄 Datoteka',
    btn_folder: '📁 Mapa',
    btn_dvd_menu: '💿 DVD Meni',
    btn_list: '📑 Seznam',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Zvok: Privzeto',
    sub_off: '💬 Podnapisi: Izklopljeno',
    btn_add_sub: '➕ Podnapis',
    theme_system: '🌓 Sistem',
    theme_gray: '⬜ Svetlo siva',
    theme_darkblue: '🟦 Temno modra (VS)',
    theme_black: '⬛ Črna (VS)',
    msg_empty_folder: 'V izbrani mapi ni podprtih predstavnostnih datotek.',
    msg_saved: 'Tehnični podatki so bili uspešno shranjeni v .txt!'
  },
  cs: {
    drop_text: '📥 Přetáhněte soubor, obraz disku nebo složku sem',
    empty_prompt: 'Media Alt Player — Přetáhněte soubor/složku sem nebo klikněte Soubor / Složka',
    save_info: '💾 Uložit Info (.txt)',
    video_stream: '🎬 VIDEO STREAM',
    audio_stream: '🎵 AUDIO STREAM',
    codec: 'Kodek:',
    resolution: 'Rozlišení:',
    bitrate: 'Datový tok:',
    samplerate: 'Vzorkování:',
    channels: 'Kanály:',
    playlist_title: '📑 Seznam souborů',
    unknown_title: 'Neznámý název',
    unknown_artist: 'Neznámý umělec',
    btn_file: '📄 Soubor',
    btn_folder: '📁 Složka',
    btn_dvd_menu: '💿 DVD Menu',
    btn_list: '📑 Seznam',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Zvuk: Výchozí',
    sub_off: '💬 Titulky: Vypnuto',
    btn_add_sub: '➕ Titulky',
    theme_system: '🌓 Systém',
    theme_gray: '⬜ Světle šedá',
    theme_darkblue: '🟦 Tmavě modrá (VS)',
    theme_black: '⬛ Černá (VS)',
    msg_empty_folder: 'Ve vybrané složce nebyly nalezeny žádné podporované soubory.',
    msg_saved: 'Technické informace byly úspěšně uloženy do souboru .txt!'
  },
  sk: {
    drop_text: '📥 Presuňte súbor, obraz disku alebo priečinok sem',
    empty_prompt: 'Media Alt Player — Presuňte súbor/priečinok sem alebo kliknite Súbor / Priečinok',
    save_info: '💾 Uložiť Info (.txt)',
    video_stream: '🎬 VIDEO STREAM',
    audio_stream: '🎵 AUDIO STREAM',
    codec: 'Kodek:',
    resolution: 'Rozlíšenie:',
    bitrate: 'Dátový tok:',
    samplerate: 'Vzorkovanie:',
    channels: 'Kanály:',
    playlist_title: '📑 Zoznam súborov',
    unknown_title: 'Neznámy názov',
    unknown_artist: 'Neznámy interpret',
    btn_file: '📄 Súbor',
    btn_folder: '📁 Priečinok',
    btn_dvd_menu: '💿 DVD Menu',
    btn_list: '📑 Zoznam',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Zvuk: Predvolený',
    sub_off: '💬 Titulky: Vypnuté',
    btn_add_sub: '➕ Titulky',
    theme_system: '🌓 Systém',
    theme_gray: '⬜ Svetlosivá',
    theme_darkblue: '🟦 Tmavomodrá (VS)',
    theme_black: '⬛ Čierna (VS)',
    msg_empty_folder: 'Vo vybratom priečinku sa nenašli žiadne podporované súbory.',
    msg_saved: 'Technické údaje boli úspešne uložené do súboru .txt!'
  },
  pl: {
    drop_text: '📥 Upuść plik, obraz płyty lub folder tutaj',
    empty_prompt: 'Media Alt Player — Przeciągnij plik/folder tutaj lub kliknij Plik / Folder',
    save_info: '💾 Zapisz Info (.txt)',
    video_stream: '🎬 STRUMIEŃ WIDEO',
    audio_stream: '🎵 STRUMIEŃ AUDIO',
    codec: 'Kodek:',
    resolution: 'Rozdzielczość:',
    bitrate: 'Bitrate:',
    samplerate: 'Próbkowanie:',
    channels: 'Kanały:',
    playlist_title: '📑 Lista odtwarzania',
    unknown_title: 'Nieznany tytuł',
    unknown_artist: 'Nieznany wykonawca',
    btn_file: '📄 Plik',
    btn_folder: '📁 Folder',
    btn_dvd_menu: '💿 Menu DVD',
    btn_list: '📑 Lista',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Domyślny',
    sub_off: '💬 Napisy: Wyłączone',
    btn_add_sub: '➕ Napisy',
    theme_system: '🌓 Systemowy',
    theme_gray: '⬜ Jasnoszary',
    theme_darkblue: '🟦 Ciemnoniebieski (VS)',
    theme_black: '⬛ Czarny (VS)',
    msg_empty_folder: 'Nie znaleziono obsługiwanych plików w wybranym folderze.',
    msg_saved: 'Informacje techniczne zostały zapisane do pliku .txt!'
  },
  de: {
    drop_text: '📥 Datei, Disc-Image oder Ordner hier ablegen',
    empty_prompt: 'Media Alt Player — Datei/Ordner hierher ziehen oder Datei / Ordner klicken',
    save_info: '💾 Info speichern (.txt)',
    video_stream: '🎬 VIDEO-STREAM',
    audio_stream: '🎵 AUDIO-STREAM',
    codec: 'Codec:',
    resolution: 'Auflösung:',
    bitrate: 'Bitrate:',
    samplerate: 'Abtastrate:',
    channels: 'Kanäle:',
    playlist_title: '📑 Wiedergabeliste',
    unknown_title: 'Unbekannter Titel',
    unknown_artist: 'Unbekannter Künstler',
    btn_file: '📄 Datei',
    btn_folder: '📁 Ordner',
    btn_dvd_menu: '💿 DVD-Menü',
    btn_list: '📑 Liste',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Standard',
    sub_off: '💬 Untertitel: Aus',
    btn_add_sub: '➕ Untertitel',
    theme_system: '🌓 System',
    theme_gray: '⬜ Hellgrau',
    theme_darkblue: '🟦 Dunkelblau (VS)',
    theme_black: '⬛ Schwarz (VS)',
    msg_empty_folder: 'Keine unterstützten Mediendateien im ausgewählten Ordner gefunden.',
    msg_saved: 'Technische Daten erfolgreich in .txt-Datei gespeichert!'
  },
  nl: {
    drop_text: '📥 Sleep bestand, schijfkopie of map hierheen',
    empty_prompt: 'Media Alt Player — Sleep bestand/map hierheen of klik Bestand / Map',
    save_info: '💾 Info opslaan (.txt)',
    video_stream: '🎬 VIDEOSTREAM',
    audio_stream: '🎵 AUDIOSTREAM',
    codec: 'Codec:',
    resolution: 'Resolutie:',
    bitrate: 'Bitrate:',
    samplerate: 'Samplefrequentie:',
    channels: 'Kanalen:',
    playlist_title: '📑 Afspeellijst',
    unknown_title: 'Onbekende titel',
    unknown_artist: 'Onbekende artiest',
    btn_file: '📄 Bestand',
    btn_folder: '📁 Map',
    btn_dvd_menu: '💿 DVD-menu',
    btn_list: '📑 Lijst',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Standaard',
    sub_off: '💬 Ondertitels: Uit',
    btn_add_sub: '➕ Ondertitel',
    theme_system: '🌓 Systeem',
    theme_gray: '⬜ Lichtgrijs',
    theme_darkblue: '🟦 Donkerblauw (VS)',
    theme_black: '⬛ Zwart (VS)',
    msg_empty_folder: 'Geen ondersteunde mediabestanden gevonden in de geselecteerde map.',
    msg_saved: 'Technische gegevens succesvol opgeslagen als .txt!'
  },
  fr: {
    drop_text: '📥 Déposez un fichier, une image disque ou un dossier ici',
    empty_prompt: 'Media Alt Player — Glissez un fichier/dossier ici ou cliquez Fichier / Dossier',
    save_info: '💾 Enregistrer Info (.txt)',
    video_stream: '🎬 FLUX VIDÉO',
    audio_stream: '🎵 FLUX AUDIO',
    codec: 'Codec :',
    resolution: 'Résolution :',
    bitrate: 'Débit :',
    samplerate: 'Échantillonnage :',
    channels: 'Canaux :',
    playlist_title: '📑 Liste de lecture',
    unknown_title: 'Titre inconnu',
    unknown_artist: 'Artiste inconnu',
    btn_file: '📄 Fichier',
    btn_folder: '📁 Dossier',
    btn_dvd_menu: '💿 Menu DVD',
    btn_list: '📑 Liste',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio : Défaut',
    sub_off: '💬 Sous-titres : Désactivés',
    btn_add_sub: '➕ Sous-titre',
    theme_system: '🌓 Système',
    theme_gray: '⬜ Gris clair',
    theme_darkblue: '🟦 Bleu foncé (VS)',
    theme_black: '⬛ Noir (VS)',
    msg_empty_folder: 'Aucun fichier multimédia pris en charge trouvé dans ce dossier.',
    msg_saved: 'Informations techniques enregistrées dans le fichier .txt !'
  },
  it: {
    drop_text: '📥 Trascina qui un file, immagine disco o cartella',
    empty_prompt: 'Media Alt Player — Trascina qui file/cartella o clicca File / Cartella',
    save_info: '💾 Salva Info (.txt)',
    video_stream: '🎬 FLUSSO VIDEO',
    audio_stream: '🎵 FLUSSO AUDIO',
    codec: 'Codec:',
    resolution: 'Risoluzione:',
    bitrate: 'Bitrate:',
    samplerate: 'Campionamento:',
    channels: 'Canali:',
    playlist_title: '📑 Scaletta',
    unknown_title: 'Titolo sconosciuto',
    unknown_artist: 'Artista sconosciuto',
    btn_file: '📄 File',
    btn_folder: '📁 Cartella',
    btn_dvd_menu: '💿 Menu DVD',
    btn_list: '📑 Lista',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Predefinito',
    sub_off: '💬 Sottotitoli: Disattivati',
    btn_add_sub: '➕ Sottotitoli',
    theme_system: '🌓 Sistema',
    theme_gray: '⬜ Grigio chiaro',
    theme_darkblue: '🟦 Blu scuro (VS)',
    theme_black: '⬛ Nero (VS)',
    msg_empty_folder: 'Nessun file multimediale supportato trovato nella cartella.',
    msg_saved: 'Informazioni tecniche salvate correttamente in .txt!'
  },
  es: {
    drop_text: '📥 Suelta un archivo, imagen de disco o carpeta aquí',
    empty_prompt: 'Media Alt Player — Arrastra archivo/carpeta aquí o haz clic Archivo / Carpeta',
    save_info: '💾 Guardar Info (.txt)',
    video_stream: '🎬 FLUJO DE VIDEO',
    audio_stream: '🎵 FLUJO DE AUDIO',
    codec: 'Códec:',
    resolution: 'Resolución:',
    bitrate: 'Tasa de bits:',
    samplerate: 'Muestreo:',
    channels: 'Canales:',
    playlist_title: '📑 Lista de reproducción',
    unknown_title: 'Título desconocido',
    unknown_artist: 'Artista desconocido',
    btn_file: '📄 Archivo',
    btn_folder: '📁 Carpeta',
    btn_dvd_menu: '💿 Menú DVD',
    btn_list: '📑 Lista',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Predeterminado',
    sub_off: '💬 Subtítulos: Desactivados',
    btn_add_sub: '➕ Subtítulo',
    theme_system: '🌓 Sistema',
    theme_gray: '⬜ Gris claro',
    theme_darkblue: '🟦 Azul oscuro (VS)',
    theme_black: '⬛ Negro (VS)',
    msg_empty_folder: 'No se encontraron archivos multimedia compatibles en la carpeta.',
    msg_saved: '¡Información técnica guardada correctamente en archivo .txt!'
  },
  ro: {
    drop_text: '📥 Trageți un fișier, imagine disc sau folder aici',
    empty_prompt: 'Media Alt Player — Trageți fișier/folder aici sau clic Fișier / Folder',
    save_info: '💾 Salvare Info (.txt)',
    video_stream: '🎬 FLUX VIDEO',
    audio_stream: '🎵 FLUX AUDIO',
    codec: 'Codec:',
    resolution: 'Rezoluție:',
    bitrate: 'Rată de biți:',
    samplerate: 'Eșantionare:',
    channels: 'Canale:',
    playlist_title: '📑 Listă de redare',
    unknown_title: 'Titlu necunoscut',
    unknown_artist: 'Artist necunoscut',
    btn_file: '📄 Fișier',
    btn_folder: '📁 Folder',
    btn_dvd_menu: '💿 Meniu DVD',
    btn_list: '📑 Listă',
    btn_info: 'ℹ Info',
    audio_default: '🔊 Audio: Implicit',
    sub_off: '💬 Subtitrări: Dezactivate',
    btn_add_sub: '➕ Subtitrare',
    theme_system: '🌓 Sistem',
    theme_gray: '⬜ Gri deschis',
    theme_darkblue: '🟦 Albastru închis (VS)',
    theme_black: '⬛ Negru (VS)',
    msg_empty_folder: 'Nu s-au găsit fișiere media acceptate în folderul selectat.',
    msg_saved: 'Informațiile tehnice au fost salvate cu succes în fișierul .txt!'
  },
  bg: {
    drop_text: '📥 Пуснете файл, образ на диск или папка тук',
    empty_prompt: 'Media Alt Player — Плъзнете файл/папка тук или натиснете Файл / Папка',
    save_info: '💾 Запази Инфо (.txt)',
    video_stream: '🎬 ВИДЕО ПОТОК',
    audio_stream: '🎵 АУДИО ПОТОК',
    codec: 'Кодек:',
    resolution: 'Резолюция:',
    bitrate: 'Битрейт:',
    samplerate: 'Честота:',
    channels: 'Канали:',
    playlist_title: '📑 Списък за възпроизвеждане',
    unknown_title: 'Неизвестно заглавие',
    unknown_artist: 'Неизвестен изпълнител',
    btn_file: '📄 Файл',
    btn_folder: '📁 Папка',
    btn_dvd_menu: '💿 DVD Меню',
    btn_list: '📑 Списък',
    btn_info: 'ℹ Инфо',
    audio_default: '🔊 Аудио: По подразбиране',
    sub_off: '💬 Субтитри: Изключени',
    btn_add_sub: '➕ Субтитри',
    theme_system: '🌓 Системна',
    theme_gray: '⬜ Светлосива',
    theme_darkblue: '🟦 Тъмносиня (VS)',
    theme_black: '⬛ Черна (VS)',
    msg_empty_folder: 'В избраната папка не са намерени поддържани медийни файлове.',
    msg_saved: 'Техническата информация е запазена успешно във файл .txt!'
  },
  uk: {
    drop_text: '📥 Перетягніть файл, образ диска або папку сюди',
    empty_prompt: 'Media Alt Player — Перетягніть файл/папку сюди або натисніть Файл / Папка',
    save_info: '💾 Зберегти Інфо (.txt)',
    video_stream: '🎬 ВІДЕОПОТІК',
    audio_stream: '🎵 АУДІОПОТІК',
    codec: 'Кодек:',
    resolution: 'Роздільна здатність:',
    bitrate: 'Бітрейт:',
    samplerate: 'Частота дискретизації:',
    channels: 'Канали:',
    playlist_title: '📑 Список відтворення',
    unknown_title: 'Невідома назва',
    unknown_artist: 'Невідомий виконавець',
    btn_file: '📄 Файл',
    btn_folder: '📁 Папка',
    btn_dvd_menu: '💿 DVD Меню',
    btn_list: '📑 Список',
    btn_info: 'ℹ Інфо',
    audio_default: '🔊 Аудіо: За замовчуванням',
    sub_off: '💬 Субтитри: Вимкнено',
    btn_add_sub: '➕ Субтитри',
    theme_system: '🌓 Системна',
    theme_gray: '⬜ Світло-сіра',
    theme_darkblue: '🟦 Темно-синя (VS)',
    theme_black: '⬛ Чорна (VS)',
    msg_empty_folder: 'У вибраній папці не знайдено підтримуваних медіафайлів.',
    msg_saved: 'Технічну інформацію успішно збережено у файл .txt!'
  }
};
let currentLang = localStorage.getItem('player_lang') || 'en';
let currentTheme = localStorage.getItem('player_theme') || 'system';

function t(key) {
  return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) || TRANSLATIONS.en[key] || key;
}

function applyLanguage(lang) {
  currentLang = TRANSLATIONS[lang] ? lang : 'en';
  localStorage.setItem('player_lang', currentLang);
  const langSel = document.getElementById('select-lang');
  if (langSel) langSel.value = currentLang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key === 'empty_prompt' && currentFilePath) return;
    el.textContent = t(key);
  });
  const dropText = document.getElementById('drop-text');
  if (dropText) dropText.textContent = t('drop_text');
}

function applyTheme(theme) {
  currentTheme = theme || 'system';
  localStorage.setItem('player_theme', currentTheme);
  document.body.setAttribute('data-theme', currentTheme);
  const themeSel = document.getElementById('select-theme');
  if (themeSel) themeSel.value = currentTheme;
}

const VIDEO_EXTS = ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpg', 'mpeg', 'm2ts', 'mts', 'ts', 'vob', '3gp', 'ogv', 'divx', 'xvid', 'rmvb', 'asf', 'wtv'];
const AUDIO_EXTS = ['dsf', 'dff', 'flac', 'wav', 'mp3', 'aac', 'm4a', 'm4b', 'ogg', 'oga', 'opus', 'wma', 'alac', 'aiff', 'aif', 'ape', 'wv', 'mpc', 'ac3', 'dts', 'mka', 'tak', 'tta'];
const IMAGE_EXTS = ['iso', 'cue', 'bin', 'nrg', 'img', 'mdf', 'mds', 'ccd', 'udi'];
const ALL_SUPPORTED_EXTS = [...VIDEO_EXTS, ...AUDIO_EXTS, ...IMAGE_EXTS];

function formatTime(sec) {
  if (!sec || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function formatBitrate(bps) {
  if (!bps || bps <= 0) return 'N/A';
  if (bps >= 1000000) return `${(bps / 1000000).toFixed(2)} Mbps`;
  return `${Math.round(bps / 1000)} kbps`;
}

async function fetchAlbumArt(filePath) {
  if (!filePath || filePath === lastCoverPath) return;
  lastCoverPath = filePath;
  extractedCoverUrl = null;
  try {
    const dataUrl = await invoke('get_album_art', { path: filePath });
    if (lastCoverPath === filePath && dataUrl) {
      extractedCoverUrl = dataUrl;
      updateSpecsUI();
    }
  } catch {
    extractedCoverUrl = null;
  }
}
function updateTrackSelectors(tracks) {
  const trackList = tracks || [];
  const audioSel = document.getElementById('select-audio');
  const subSel = document.getElementById('select-sub');
  audioSel.innerHTML = '';
  subSel.innerHTML = `<option value="no">${t('sub_off')}</option>`;

  trackList.forEach((tr) => {
    const lang = tr.lang ? `[${tr.lang.toUpperCase()}] ` : '';
    const title = tr.title || `Track #${tr.id}`;
    if (tr.type === 'audio') {
      const opt = document.createElement('option');
      opt.value = tr.id;
      opt.textContent = `🔊 ${lang}${title}`;
      if (tr.selected) opt.selected = true;
      audioSel.appendChild(opt);
    } else if (tr.type === 'sub') {
      const opt = document.createElement('option');
      opt.value = tr.id;
      opt.textContent = `💬 ${lang}${title}`;
      if (tr.selected) opt.selected = true;
      subSel.appendChild(opt);
    }
  });

  if (audioSel.options.length === 0) {
    audioSel.innerHTML = `<option value="auto">${t('audio_default')}</option>`;
  }
}

function syncOverlayState() {
  const hudOpen = !document.getElementById('info-hud').classList.contains('hidden');
  const plOpen = !document.getElementById('playlist-panel').classList.contains('hidden');
  const isOverlayOpen = hudOpen || plOpen;
  const s = currentState;
  const hasVisualOutput = Boolean(s['video-codec'] || s['current-tracks/video/albumart']);
  const isIdle = !currentFilePath;

  const banner = document.getElementById('startup-banner');
  if (banner) {
    banner.classList.toggle('hidden', !isIdle);
  }

  const wasPlayingVideo = document.body.classList.contains('playing-video');
  const isNowPlayingVideo = hasVisualOutput && !isIdle;

  document.body.classList.toggle('playing-video', isNowPlayingVideo);
  document.body.classList.toggle('overlay-open', isOverlayOpen && !isIdle);

  const isFull = isIdle || !hasVisualOutput || isOverlayOpen;
  if (isOverlayOpen || !isNowPlayingVideo) {
    clearTimeout(idleTimer);
    document.body.classList.remove('idle-ui');
    invoke('set_ui_overlay', { full: isFull, hidden: false }).catch(() => {});
  } else if (!wasPlayingVideo && isNowPlayingVideo) {
    invoke('set_ui_overlay', { full: false, hidden: false }).catch(() => {});
    resetIdleTimer();
  } else {
    const isCurrentlyHidden = document.body.classList.contains('idle-ui');
    invoke('set_ui_overlay', { full: isFull, hidden: isCurrentlyHidden }).catch(() => {});
  }
}

async function refreshAudioParams() {
  if (!mpvReady || !currentFilePath) return;
  try {
    const [rate, chCount, hrCh, bitrate] = await Promise.all([
      getProperty('audio-params/samplerate', 'int64').catch(() => null),
      getProperty('audio-params/channel-count', 'int64').catch(() => null),
      getProperty('audio-params/hr-channels', 'string').catch(() => null),
      getProperty('audio-bitrate', 'int64').catch(() => null)
    ]);
    if (rate) currentState['audio-params/samplerate'] = rate;
    if (chCount) currentState['audio-params/channel-count'] = chCount;
    if (hrCh) currentState['audio-params/hr-channels'] = hrCh;
    if (bitrate) currentState['audio-bitrate'] = bitrate;
    updateSpecsUI();
  } catch (e) {
    console.warn('Audio params refresh failed:', e);
  }
}

function updateSpecsUI() {
  const s = currentState;
  const hasRealVideo = Boolean(s['video-codec'] && !s['current-tracks/video/albumart']);
  syncOverlayState();
  const videoBox = document.getElementById('video-specs');

  if (hasRealVideo) {
    videoBox.classList.remove('hidden');
    document.getElementById('v-codec').textContent = (s['video-codec'] || '-').toUpperCase();
    document.getElementById('v-res').textContent = (s['width'] && s['height']) ? `${s['width']}x${s['height']}` : '-';
    const fps = s['estimated-vf-fps'] || s['container-fps'];
    document.getElementById('v-fps').textContent = fps ? `${Number(fps).toFixed(3)} fps` : '-';
    document.getElementById('v-bitrate').textContent = formatBitrate(s['video-bitrate']);
  } else {
    videoBox.classList.add('hidden');
  }

  const audioBox = document.getElementById('audio-specs');
  if (s['audio-codec-name']) {
    audioBox.classList.remove('hidden');
    document.getElementById('a-codec').textContent = s['audio-codec-name'].toUpperCase();
    const rate = s['audio-params/samplerate'];
    document.getElementById('a-rate').textContent = rate ? `${rate} Hz (${(rate / 1000).toFixed(1)} kHz)` : '-';
    document.getElementById('a-bitrate').textContent = formatBitrate(s['audio-bitrate']);
    const chCount = s['audio-params/channel-count'];
    const chLayout = s['audio-params/hr-channels'];
    document.getElementById('a-channels').textContent = chCount ? `${chCount} ch (${chLayout || ''})` : '-';
  } else {
    audioBox.classList.add('hidden');
  }

  const audioFallback = document.getElementById('audio-cover-fallback');
  const artImg = document.getElementById('album-art-img');
  const iconFallback = document.getElementById('music-icon-fallback');
  if (!hasRealVideo && s['audio-codec-name']) {
    audioFallback.classList.remove('hidden');
    if (extractedCoverUrl) {
      artImg.src = extractedCoverUrl;
      artImg.classList.remove('hidden');
      iconFallback.classList.add('hidden');
    } else {
      artImg.classList.add('hidden');
      iconFallback.classList.remove('hidden');
    }
    document.getElementById('tag-title').textContent = s['media-title'] || document.getElementById('file-name').textContent;
    document.getElementById('tag-artist').textContent = s['metadata/by-key/artist'] || s['metadata/by-key/ARTIST'] || t('unknown_artist');
    document.getElementById('tag-album').textContent = s['metadata/by-key/album'] || s['metadata/by-key/ALBUM'] || '';
  } else {
    audioFallback.classList.add('hidden');
  }
}
async function playTarget(targetUrl, displayName, badgeText, dvdMode = false, appendMode = false) {
  if (!appendMode) {
    currentFilePath = targetUrl;
    currentState = {};
    isDvdActive = dvdMode;
    document.getElementById('file-name').textContent = displayName;
    document.getElementById('file-ext').textContent = badgeText;
    document.getElementById('btn-dvd-menu').classList.toggle('hidden', !dvdMode);
    document.querySelectorAll('#playlist-items li').forEach((li) => {
      li.classList.toggle('active', li.dataset.path === targetUrl);
    });
    if (!dvdMode) {
      fetchAlbumArt(targetUrl);
    }
    syncOverlayState();
  }
  if (!mpvReady) {
    await message('libmpv nije inicijaliziran! Provjerite nalazi li se libmpv-2.dll u istoj mapi uz MediaAltPlayer.exe.', { title: 'Greška', kind: 'error' });
    return;
  }
  try {
    const cleanUrl = dvdMode ? targetUrl : targetUrl.replace(/\\/g, '/');
    await command('loadfile', [cleanUrl, appendMode ? 'append' : 'replace']);
    if (!appendMode) {
      await setProperty('pause', false);
    }
  } catch (err) {
    await message(`Greška kod reprodukcije:\n${err}`, { title: 'MPV Greška', kind: 'error' });
  }
}

async function playFile(filePath, appendMode = false) {
  const fullName = filePath.split(/[\\/]/).pop();
  const ext = fullName.includes('.') ? fullName.split('.').pop().toLowerCase() : '';
  if (ext === 'iso') {
    await playTarget(`dvdnav:///${filePath.replace(/\\/g, '/')}`, fullName, 'ISO / DISC', true, appendMode);
  } else {
    await playTarget(filePath, fullName, ext.toUpperCase() || 'FILE', false, appendMode);
  }
}

async function loadFolder(folderPath) {
  const entries = await readDir(folderPath);
  const folderName = folderPath.split(/[\\/]/).pop();

  const hasVideoTs = entries.some((e) => e.name.toUpperCase() === 'VIDEO_TS' || e.name.toUpperCase() === 'VIDEO_TS.IFO');
  const hasBdmv = entries.some((e) => e.name.toUpperCase() === 'BDMV' || e.name.toUpperCase() === 'INDEX.BDMV');

  if (hasVideoTs) {
    await playTarget(`dvdnav:///${folderPath.replace(/\\/g, '/')}`, `${folderName} (DVD)`, 'DVD-VIDEO', true);
    return;
  }
  if (hasBdmv) {
    await playTarget(`bd:///${folderPath.replace(/\\/g, '/')}`, `${folderName} (Blu-ray)`, 'BLU-RAY', false);
    return;
  }

  const mediaFiles = entries
    .filter((e) => e.isFile && ALL_SUPPORTED_EXTS.includes(e.name.split('.').pop().toLowerCase()))
    .map((e) => `${folderPath}\\${e.name}`)
    .sort();

  if (mediaFiles.length === 0) {
    await message(t('msg_empty_folder'), { title: 'Info', kind: 'info' });
    return;
  }

  playlist = mediaFiles;
  const ul = document.getElementById('playlist-items');
  ul.innerHTML = '';
  playlist.forEach((path, idx) => {
    const li = document.createElement('li');
    li.textContent = path.split(/[\\/]/).pop();
    li.dataset.path = path;
    li.addEventListener('click', () => command('playlist-play-index', [idx]));
    ul.appendChild(li);
  });

  document.getElementById('playlist-panel').classList.remove('hidden');
  document.getElementById('btn-playlist-toggle').classList.remove('hidden');
  syncOverlayState();
  await playFile(playlist[0], false);
  for (let i = 1; i < playlist.length; i++) {
    await playFile(playlist[i], true);
  }
}

async function saveInfoToTxt() {
  if (!currentFilePath) return;
  const s = currentState;
  const fullName = document.getElementById('file-name').textContent;
  const ext = document.getElementById('file-ext').textContent;

  const lines = [
    '========================================',
    'MEDIA ALT PLAYER - TECHNICAL REPORT',
    '========================================',
    `Name         : ${fullName}`,
    `Source       : ${currentFilePath}`,
    `Format / Ext : ${ext}`,
    `Duration     : ${formatTime(duration)}`,
    ''
  ];

  if (s['video-codec'] && !s['current-tracks/video/albumart']) {
    lines.push(
      '--- VIDEO STREAM ---',
      `Video Codec   : ${(s['video-codec'] || '-').toUpperCase()}`,
      `Resolution    : ${s['width']}x${s['height']}`,
      `FPS           : ${(s['estimated-vf-fps'] || s['container-fps'] || 0).toFixed(3)} fps`,
      `Video Bitrate : ${formatBitrate(s['video-bitrate'])}`,
      ''
    );
  }

  if (s['audio-codec-name']) {
    lines.push(
      '--- AUDIO STREAM ---',
      `Audio Codec   : ${s['audio-codec-name'].toUpperCase()}`,
      `Sample Rate   : ${s['audio-params/samplerate']} Hz`,
      `Audio Bitrate : ${formatBitrate(s['audio-bitrate'])}`,
      `Channels      : ${s['audio-params/channel-count']} (${s['audio-params/hr-channels'] || ''})`,
      ''
    );
  }

  const artist = s['metadata/by-key/artist'] || s['metadata/by-key/ARTIST'];
  const album = s['metadata/by-key/album'] || s['metadata/by-key/ALBUM'];
  if (artist || album || s['media-title']) {
    lines.push(
      '--- METADATA (TAGS) ---',
      `Title  : ${s['media-title'] || '-'}`,
      `Artist : ${artist || '-'}`,
      `Album  : ${album || '-'}`,
      ''
    );
  }

  const cleanName = fullName.replace(/[<>:"/\\|?*]/g, '_');
  const savePath = await save({
    defaultPath: `${cleanName}_info.txt`,
    filters: [{ name: 'Text File', extensions: ['txt'] }]
  });

  if (savePath) {
    await writeTextFile(savePath, lines.join('\n'));
    await message(t('msg_saved'), { title: 'Info', kind: 'info' });
  }
}
function bindUIEvents() {
  const bannerImg = document.getElementById('banner-img');
  if (bannerImg) bannerImg.src = bannerUrl;

  document.getElementById('select-theme').addEventListener('change', (e) => applyTheme(e.target.value));
  document.getElementById('select-lang').addEventListener('change', (e) => applyLanguage(e.target.value));

  document.getElementById('btn-open-file').addEventListener('click', async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [
          { name: 'All Supported Media & Images', extensions: ALL_SUPPORTED_EXTS },
          { name: 'Video Files', extensions: VIDEO_EXTS },
          { name: 'Audio & Hi-Res DSD (incl. M4B)', extensions: AUDIO_EXTS },
          { name: 'Disc Images (ISO, CUE, BIN, NRG...)', extensions: IMAGE_EXTS },
          { name: 'All Files (*.*)', extensions: ['*'] }
        ]
      });
      if (selected) {
        playlist = [];
        document.getElementById('playlist-panel').classList.add('hidden');
        document.getElementById('btn-playlist-toggle').classList.add('hidden');
        await playFile(selected, false);
      }
    } catch (err) {
      await message(`Greška kod otvaranja datoteke: ${err}`, { title: 'Greška', kind: 'error' });
    }
  });

  document.getElementById('btn-open-folder').addEventListener('click', async () => {
    try {
      const selected = await open({ directory: true, multiple: false });
      if (selected) await loadFolder(selected);
    } catch (err) {
      await message(`Greška kod otvaranja mape: ${err}`, { title: 'Greška', kind: 'error' });
    }
  });

  document.getElementById('btn-load-sub').addEventListener('click', async () => {
    const subFile = await open({
      multiple: false,
      filters: [{ name: 'Subtitles', extensions: ['srt', 'ass', 'ssa', 'vtt', 'sub'] }]
    });
    if (subFile && mpvReady) await command('sub-add', [subFile.replace(/\\/g, '/'), 'select']);
  });

  document.getElementById('btn-dvd-menu').addEventListener('click', () => mpvReady && command('discnav', ['menu']));
  document.getElementById('btn-save-info').addEventListener('click', saveInfoToTxt);
  document.getElementById('select-audio').addEventListener('change', (e) => mpvReady && setProperty('aid', Number(e.target.value)));
  document.getElementById('select-sub').addEventListener('change', (e) => {
    if (!mpvReady) return;
    const val = e.target.value;
    setProperty('sid', val === 'no' ? 'no' : Number(val));
  });
  document.getElementById('btn-play').addEventListener('click', () => mpvReady && command('cycle', ['pause']));
  document.getElementById('btn-stop').addEventListener('click', () => {
    if (!mpvReady) return;
    command('stop');
    currentFilePath = '';
    currentState = {};
    isDvdActive = false;
    extractedCoverUrl = null;
    lastCoverPath = '';
    document.getElementById('btn-dvd-menu').classList.add('hidden');
    document.getElementById('info-hud').classList.add('hidden');
    document.getElementById('playlist-panel').classList.add('hidden');
    document.getElementById('audio-cover-fallback').classList.add('hidden');
    syncOverlayState();
  });

  document.getElementById('btn-info').addEventListener('click', () => {
    document.getElementById('info-hud').classList.toggle('hidden');
    syncOverlayState();
  });
  document.getElementById('btn-toggle-hud').addEventListener('click', () => {
    document.getElementById('info-hud').classList.add('hidden');
    syncOverlayState();
  });

  document.getElementById('btn-playlist-toggle').addEventListener('click', () => {
    document.getElementById('playlist-panel').classList.toggle('hidden');
    syncOverlayState();
  });
  document.getElementById('btn-close-playlist').addEventListener('click', () => {
    document.getElementById('playlist-panel').classList.add('hidden');
    syncOverlayState();
  });

  document.getElementById('btn-fs').addEventListener('click', async () => {
    const isFs = await appWindow.isFullscreen();
    await appWindow.setFullscreen(!isFs);
  });

  const seekBar = document.getElementById('seek-bar');
  seekBar.addEventListener('mousedown', () => { isSeeking = true; });
  seekBar.addEventListener('mouseup', async () => {
    if (duration > 0 && mpvReady) await setProperty('time-pos', (seekBar.value / 100) * duration);
    isSeeking = false;
  });
  document.getElementById('vol-bar').addEventListener('input', (e) => mpvReady && setProperty('volume', Number(e.target.value)));

  window.addEventListener('mousemove', resetIdleTimer);
  window.addEventListener('mousedown', resetIdleTimer);
  window.addEventListener('keydown', async (e) => {
    resetIdleTimer();
    if (e.code === 'Space') { e.preventDefault(); if (mpvReady) await command('cycle', ['pause']); }
    if (e.key.toLowerCase() === 'f') {
      const isFs = await appWindow.isFullscreen();
      await appWindow.setFullscreen(!isFs);
    }
    if (e.key.toLowerCase() === 'i') {
      document.getElementById('info-hud').classList.toggle('hidden');
      syncOverlayState();
    }
    if (mpvReady) {
      if (isDvdActive) {
        if (e.code === 'ArrowUp') await command('discnav', ['up']);
        if (e.code === 'ArrowDown') await command('discnav', ['down']);
        if (e.code === 'ArrowLeft') await command('discnav', ['left']);
        if (e.code === 'ArrowRight') await command('discnav', ['right']);
        if (e.code === 'Enter') await command('discnav', ['select']);
      } else {
        if (e.code === 'ArrowLeft') await command('seek', [-10]);
        if (e.code === 'ArrowRight') await command('seek', [10]);
      }
    }
  });
}
async function setupPlayer() {
  applyTheme(currentTheme);
  applyLanguage(currentLang);
  bindUIEvents();
  syncOverlayState();
  await listen('mouse-moved', () => {
    resetIdleTimer();
  });

  const props = [
    ['time-pos', 'double', 'none'],
    ['duration', 'double', 'none'],
    ['pause', 'flag'],
    ['playlist-pos', 'int64', 'none'],
    ['track-list', 'node', 'none'],
    ['mouse-pos', 'node', 'none'],
    ['video-codec', 'string', 'none'],
    ['video-bitrate', 'int64', 'none'],
    ['width', 'int64', 'none'],
    ['height', 'int64', 'none'],
    ['estimated-vf-fps', 'double', 'none'],
    ['container-fps', 'double', 'none'],
    ['current-tracks/video/albumart', 'flag', 'none'],
    ['audio-codec-name', 'string', 'none'],
    ['audio-bitrate', 'int64', 'none'],
    ['audio-params/samplerate', 'int64', 'none'],
    ['audio-params/channel-count', 'int64', 'none'],
    ['audio-params/hr-channels', 'string', 'none'],
    ['media-title', 'string', 'none'],
    ['metadata/by-key/artist', 'string', 'none'],
    ['metadata/by-key/ARTIST', 'string', 'none'],
    ['metadata/by-key/album', 'string', 'none'],
    ['metadata/by-key/ALBUM', 'string', 'none']
  ];

    try {
    await init({
      initialOptions: {
        'vo': 'gpu',
        'hwdec': 'auto-safe',
        'keep-open': 'no',
        'force-window': 'yes',
        'audio-display': 'embedded-first',
        'input-cursor': 'yes',
        'input-vo-keyboard': 'yes',
        'sub-auto': 'fuzzy',
        'sid': 'auto',
        'sub-visibility': 'yes',
        'sub-font': 'Segoe UI',
        'sub-font-size': '44',
        'sub-pos': '88',
        'sub-fix-timing': 'yes',
        'blend-subtitles': 'video',
        'sub-codepage': 'auto'
      },
      observedProperties: props
    });

    mpvReady = true;


    await observeProperties(props, ({ name, data }) => {
      if (name === 'mouse-pos') {
        resetIdleTimer();
        return;
      }

      currentState[name] = data;

      if (name === 'playlist-pos' && data >= 0 && playlist[data]) {
        const trackPath = playlist[data];
        currentFilePath = trackPath;
        delete currentState['audio-params/samplerate'];
        delete currentState['audio-params/channel-count'];
        delete currentState['audio-params/hr-channels'];
        delete currentState['audio-bitrate'];

        const fullName = trackPath.split(/[\\/]/).pop();
        const ext = fullName.includes('.') ? fullName.split('.').pop().toLowerCase() : '';
        document.getElementById('file-name').textContent = fullName;
        document.getElementById('file-ext').textContent = ext.toUpperCase() || 'FILE';
        document.querySelectorAll('#playlist-items li').forEach((li, idx) => {
          li.classList.toggle('active', idx === data);
        });
        fetchAlbumArt(trackPath);
        setTimeout(refreshAudioParams, 250);
      }

      if (name === 'audio-codec-name' && data) {
        setTimeout(refreshAudioParams, 150);
      }

      if (name === 'track-list') updateTrackSelectors(data);
      if (name === 'duration' && data > 0) {
        duration = data;
        document.getElementById('time-total').textContent = formatTime(data);
      }
      if (name === 'time-pos') {
        if (!isSeeking && duration > 0) {
          document.getElementById('time-current').textContent = formatTime(data);
          document.getElementById('seek-bar').value = (data / duration) * 100;
        }
        return;
      }
      updateSpecsUI();
    });
  } catch (err) {
    console.error('MPV Init Error:', err);
    document.getElementById('file-name').textContent = `MPV Init Error: ${err}`;
  }

  try {
    await appWindow.onDragDropEvent(async (event) => {
      const overlay = document.getElementById('drop-overlay');
      if (event.payload.type === 'over') {
        overlay.classList.remove('hidden');
      } else if (event.payload.type === 'leave') {
        overlay.classList.add('hidden');
      } else if (event.payload.type === 'drop') {
        overlay.classList.add('hidden');
        const paths = event.payload.paths;
        if (paths && paths.length > 0) {
          const firstPath = paths[0];
          const info = await stat(firstPath);
          if (info.isDirectory) {
            await loadFolder(firstPath);
          } else if (/\.(srt|ass|ssa|vtt|sub)$/i.test(firstPath)) {
            if (mpvReady) await command('sub-add', [firstPath.replace(/\\/g, '/'), 'select']);
          } else {
            playlist = [];
            document.getElementById('playlist-panel').classList.add('hidden');
            document.getElementById('btn-playlist-toggle').classList.add('hidden');
            await playFile(firstPath, false);
          }
        }
      }
    });
  } catch (err) {
    console.error('Window Events Error:', err);
  }
}

document.addEventListener('DOMContentLoaded', setupPlayer);
