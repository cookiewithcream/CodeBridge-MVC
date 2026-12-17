<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class InteractionModel
{
    public function __construct(private PDO $db) {}
    public function toggleVote(int $questionId,int $userId,int $value): array {
        $s=$this->db->prepare('SELECT id,vote_value FROM question_votes WHERE question_id=? AND user_id=?');$s->execute([$questionId,$userId]);$old=$s->fetch();
        if($old && (int)$old['vote_value']===$value){$d=$this->db->prepare('DELETE FROM question_votes WHERE id=?');$d->execute([$old['id']]);$message='Vote removed.';}
        elseif($old){$u=$this->db->prepare('UPDATE question_votes SET vote_value=? WHERE id=?');$u->execute([$value,$old['id']]);$message='Vote updated.';}
        else{$i=$this->db->prepare('INSERT INTO question_votes(question_id,user_id,vote_value) VALUES(?,?,?)');$i->execute([$questionId,$userId,$value]);$message='Vote saved.';}
        $score=$this->db->prepare('SELECT COALESCE(SUM(vote_value),0) FROM question_votes WHERE question_id=?');$score->execute([$questionId]);
        return ['message'=>$message,'score'=>(int)$score->fetchColumn()];
    }
    public function bookmarks(int $userId): array {
        $s=$this->db->prepare("SELECT q.id,q.user_id,q.title,q.body,q.language,q.created_at,u.full_name,
            COALESCE(v.score,0) score,COALESCE(a.answer_count,0) answer_count
            FROM bookmarks b JOIN questions q ON q.id=b.question_id JOIN users u ON u.id=q.user_id
            LEFT JOIN (SELECT question_id,SUM(vote_value) score FROM question_votes GROUP BY question_id) v ON v.question_id=q.id
            LEFT JOIN (SELECT question_id,COUNT(*) answer_count FROM answers GROUP BY question_id) a ON a.question_id=q.id
            WHERE b.user_id=? ORDER BY b.created_at DESC");
        $s->execute([$userId]);return $s->fetchAll();
    }
    public function toggleBookmark(int $questionId,int $userId): bool {
        $s=$this->db->prepare('SELECT id FROM bookmarks WHERE user_id=? AND question_id=?');$s->execute([$userId,$questionId]);
        if($s->fetchColumn()){$d=$this->db->prepare('DELETE FROM bookmarks WHERE user_id=? AND question_id=?');$d->execute([$userId,$questionId]);return false;}
        $i=$this->db->prepare('INSERT INTO bookmarks(user_id,question_id) VALUES(?,?)');$i->execute([$userId,$questionId]);return true;
    }
}
