<?php
declare(strict_types=1);
require __DIR__ . '/../queue.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');

function reply(mixed $value, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($value, JSON_THROW_ON_ERROR);
    exit;
}

$directory = dirname(__DIR__) . '/data';
if (!is_dir($directory)) {
    mkdir($directory, 0700, true);
}
$db = queueDatabase(getenv('QUEUE_DB') ?: "$directory/queue.sqlite");
$view = $_GET['view'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET' && $view === 'display') {
    reply($db->query("SELECT ticket FROM bookings WHERE state='called' ORDER BY ticket")->fetchAll(PDO::FETCH_COLUMN));
}
if ($method === 'GET' && $view === 'staff') {
    reply($db->query("SELECT ticket,state,revision FROM bookings WHERE state <> 'booked' ORDER BY ticket")->fetchAll(PDO::FETCH_ASSOC));
}
if ($method !== 'POST') {
    reply(['error' => 'Unknown request.'], 404);
}
if (strtok($_SERVER['CONTENT_TYPE'] ?? '', ';') !== 'application/json') {
    reply(['error' => 'Send a JSON request.'], 415);
}
try {
    $body = json_decode(file_get_contents('php://input'), true, flags: JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    reply(['error' => 'Invalid JSON.'], 400);
}
if (!is_array($body)) {
    reply(['error' => 'Expected a JSON object.'], 400);
}
if ($view === 'checkin') {
    $code = is_string($body['code'] ?? null) ? strtoupper(trim($body['code'])) : '';
    $result = checkIn($db, $code);
    reply($result ?? ['error' => 'Booking code not found. Check the code on your appointment slip.'], $result ? 200 : 404);
}
if ($view === 'transition') {
    foreach (['ticket','action','state'] as $field) {
        if (!is_string($body[$field] ?? null)) {
            reply(['error' => 'Missing ticket or action.'], 422);
        }
    }
    if (!is_int($body['revision'] ?? null)) {
        reply(['error' => 'Missing ticket revision.'], 422);
    }
    if (!transition($db, $body['ticket'], $body['action'], $body['state'], $body['revision'])) {
        reply(['error' => 'The ticket has changed. Review the refreshed queue.'], 409);
    }
    reply(['ok' => true]);
}
reply(['error' => 'Unknown action.'], 404);
