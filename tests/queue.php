<?php
declare(strict_types=1);
require __DIR__.'/../queue.php';

$db = queueDatabase(':memory:');
function expect(bool $condition, string $message): void
{
    if (!$condition) throw new RuntimeException($message);
    echo "PASS $message\n";
}
$first = checkIn($db, 'OAK-714');
expect($first === ['ticket'=>'A-014','state'=>'waiting'], 'first check-in returns fixture ticket');
expect(checkIn($db, 'OAK-714') === $first, 'replay returns the same ticket');
expect((int)$db->query("SELECT count(*) FROM bookings WHERE state='waiting'")->fetchColumn() === 1, 'one queue entry after replay');
expect(transition($db,'A-014','call','waiting',1), 'clerk can call waiting ticket');
expect(checkIn($db, 'OAK-714')['state'] === 'called', 'visitor retry after call preserves called state');
expect(transition($db,'A-014','miss','called',2), 'clerk can mark missed');
expect(transition($db,'A-014','recall','missed',3), 'missed ticket can be recalled');
expect(!transition($db,'A-014','miss','called',2), 'delayed original miss cannot undo recall');
expect(transition($db,'A-014','serve','called',4), 'clerk can finish recalled visit');
expect(checkIn($db, 'INVALID') === null, 'unknown code rejected');
