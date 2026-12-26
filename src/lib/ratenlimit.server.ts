const FENSTER_MS = 60_000;
const STANDARD_LIMIT = 30;

// Kunden im selben WLAN teilen sich eine Adresse und damit das Limit.
// Ungültige Werte und Werte unter 1 ergeben den Standard: abschalten lässt sich das Limit nicht
function limitAusEnv(): number {
	const wert = process.env.CHECKIN_LIMIT_PRO_MINUTE?.trim();
	if (!wert) return STANDARD_LIMIT;
	const zahl = Number(wert);
	if (Number.isSafeInteger(zahl) && zahl >= 1) return zahl;
	console.error(
		`CHECKIN_LIMIT_PRO_MINUTE ist keine Zahl ab 1, es gilt ${STANDARD_LIMIT}`,
	);
	return STANDARD_LIMIT;
}

const MAX_ANFRAGEN = limitAusEnv();

// Liegt im Arbeitsspeicher, gilt also pro Instanz und bremst nur einfachen Missbrauch
const anfragen = new Map<string, { anzahl: number; beginn: number }>();

export function limitUeberschritten(ip: string): boolean {
	const jetzt = Date.now();
	for (const [schluessel, eintrag] of anfragen) {
		if (jetzt - eintrag.beginn >= FENSTER_MS) anfragen.delete(schluessel);
	}
	const eintrag = anfragen.get(ip);
	if (!eintrag) {
		anfragen.set(ip, { anzahl: 1, beginn: jetzt });
		return false;
	}
	eintrag.anzahl += 1;
	return eintrag.anzahl > MAX_ANFRAGEN;
}
