<?php
// TavInvest – require PHP 8 and mail() configured by the host.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function result(int $code, array $response = ['ok' => false]): void {
    http_response_code($code);
    echo json_encode($response);
    exit;
}

$recipient = 'info@tavinvestproperty.de';
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($host, ['www.tavinvestproperty.de', 'tavinvestproperty.de'], true)) {
    result(403);
}
if ($method === 'GET') {
    result(200, ['ready' => is_callable('mail')]);
}
if ($method !== 'POST') {
    header('Allow: GET, POST');
    result(405);
}
if (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== 'https://' . $host) {
    result(403);
}
if (!is_callable('mail')) result(503);
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 20000 || !empty($_POST['website'])) result(400);

function field(string $key, int $max, bool $multiline = false): string {
    $val = $_POST[$key] ?? '';
    if (!is_string($val) || strlen($val) > $max * 4 || preg_match('//u', $val) !== 1) result(400);
    if (!$multiline && preg_match('/[\r\n\x00]/', $val)) result(400);
    return trim(str_replace("\0", '', $val));
}

$kinds = [
    'miete' => ['Wohnung mieten', 'Zimmer ab', 'Maximale Kaltmiete in Euro'],
    'kauf' => ['Immobilie kaufen', 'Immobilienart', 'Maximaler Kaufpreis in Euro'],
    'verkauf' => ['Immobilie anbieten', 'Wohnfläche in m²', 'Baujahr'],
    'grund' => ['Grundstück anbieten', 'Grundstücksfläche in m²', 'Aktuelle Nutzung'],
    'neubau' => ['Neubauprojekt', 'Vorhaben', 'Zeitrahmen'],
    'verwaltung' => ['Immobilienverwaltung', 'Objektanschrift', 'Wohnung oder Bereich'],
    'termin' => ['Beratungstermin', 'Wunschtermin', 'Alternative'],
    'sonstiges' => ['Sonstiges Anliegen', '', '']
];
$key = field('thema', 20);
$name = field('name', 90);
$sender = field('email', 160);
$text = field('nachricht', 1800, true);
if (!isset($kinds[$key]) || $name === '' || $text === '' || !filter_var($sender, FILTER_VALIDATE_EMAIL)) result(422);
$topic = $kinds[$key];
$rows = ['TavInvest Property GmbH', $topic[0], '', 'Name: ' . $name, 'E-Mail: ' . $sender];
foreach (['Telefon' => field('telefon',35), 'Ort / PLZ' => field('ort',80), $topic[1] => field('info0',100), $topic[2] => field('info1',100)] as $label => $value) {
    if ($label !== '' && $value !== '') $rows[] = $label . ': ' . $value;
}
$rows[] = '';
$rows[] = $text;

// Retain only recent timestamps in a small set of non-public temporary files.
$slot = abs(crc32(__DIR__ . ($_SERVER['REMOTE_ADDR'] ?? ''))) % 2048;
$file = sys_get_temp_dir() . '/tv-inquiry-' . substr(hash('sha256', __DIR__), 0, 20) . '-' . $slot;
$lock = @fopen($file, 'c+');
if (!$lock || !flock($lock, LOCK_EX)) result(503);
$now = time();
$log = array_filter(explode(',', (string)stream_get_contents($lock)), static fn($t) => (int)$t > $now - 600);
if (count($log) >= 5) result(429);
$log[] = $now;
ftruncate($lock, 0);
rewind($lock);
fwrite($lock, implode(',', $log));
flock($lock, LOCK_UN);
fclose($lock);

$headers = [
    'From' => 'TavInvest Website <info@tavinvestproperty.de>',
    'Reply-To' => $sender,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64'
];
$subject = '=?UTF-8?B?' . base64_encode('Website | ' . $topic[0]) . '?=';
$body = chunk_split(base64_encode(implode("\r\n", $rows)));
$accepted = @mail($recipient, $subject, $body, $headers);
result($accepted ? 200 : 502, ['ok' => $accepted]);

