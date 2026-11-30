<?php
declare(strict_types=1);

function queueDatabase(string $path): PDO
{
    $db = new PDO('sqlite:' . $path, options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec("PRAGMA busy_timeout=5000");
    $db->exec("CREATE TABLE IF NOT EXISTS bookings (
        code TEXT PRIMARY KEY, ticket TEXT NOT NULL UNIQUE, revision INTEGER NOT NULL DEFAULT 0,
        state TEXT NOT NULL DEFAULT 'booked'
            CHECK (state IN ('booked','waiting','called','missed','served'))
    )");
    $db->exec("INSERT OR IGNORE INTO bookings (code,ticket) VALUES
        ('OAK-714','A-014'),('ELM-528','A-028')");
    return $db;
}

function checkIn(PDO $db, string $code): ?array
{
    // A lost response can arrive after the clerk has called the visitor. Preserve that state on replay.
    $update = $db->prepare("UPDATE bookings SET state='waiting',revision=revision+1 WHERE code=? AND state='booked'");
    $update->execute([$code]);
    $query = $db->prepare('SELECT ticket,state FROM bookings WHERE code=?');
    $query->execute([$code]);
    return $query->fetch(PDO::FETCH_ASSOC) ?: null;
}

function transition(PDO $db, string $ticket, string $action, string $expected, int $revision): bool
{
    $routes = [
        'call' => ['waiting','called'], 'miss' => ['called','missed'],
        'recall' => ['missed','called'], 'serve' => ['called','served']
    ];
    if (!isset($routes[$action]) || $routes[$action][0] !== $expected) {
        return false;
    }
    $change = $db->prepare('UPDATE bookings SET state=?,revision=revision+1 WHERE ticket=? AND state=? AND revision=?');
    $change->execute([$routes[$action][1], $ticket, $expected, $revision]);
    return $change->rowCount() === 1;
}
