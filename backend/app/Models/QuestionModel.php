<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class QuestionModel
{
    public function __construct(private PDO $db) {}
    public function all(array $filters=[]): array {
        $sql="SELECT q.id,q.user_id,q.title,q.body,q.language,q.created_at,u.full_name,
              COALESCE(v.score,0) score,COALESCE(a.answer_count,0) answer_count
              FROM questions q JOIN users u ON u.id=q.user_id
              LEFT JOIN (SELECT question_id,SUM(vote_value) score FROM question_votes GROUP BY question_id) v ON v.question_id=q.id
              LEFT JOIN (SELECT question_id,COUNT(*) answer_count FROM answers GROUP BY question_id) a ON a.question_id=q.id";
        $where=[];$params=[];
        if (!empty($filters['q'])) { $where[]='(q.title LIKE ? OR q.body LIKE ?)'; $term='%'.$filters['q'].'%'; $params[]=$term;$params[]=$term; }
        if (!empty($filters['language']) && $filters['language']!=='all') { $where[]='q.language=?';$params[]=$filters['language']; }
        if ($where) $sql.=' WHERE '.implode(' AND ',$where);
        $sort=$filters['sort']??'newest';
        $sql.=$sort==='trending'?' ORDER BY score DESC,q.created_at DESC':' ORDER BY q.created_at DESC';
        $sql.=' LIMIT 100';
        $s=$this->db->prepare($sql);$s->execute($params);$rows=$s->fetchAll();
        foreach($rows as &$row){$row['tags']=$this->tags((int)$row['id']);}
        return $rows;
    }
    public function find(int $id): ?array {
        $s=$this->db->prepare("SELECT q.id,q.user_id,q.title,q.body,q.language,q.created_at,u.full_name,
            COALESCE((SELECT SUM(vote_value) FROM question_votes WHERE question_id=q.id),0) score
            FROM questions q JOIN users u ON u.id=q.user_id WHERE q.id=?");
        $s->execute([$id]);$row=$s->fetch(); if(!$row)return null;
        $this->db->prepare('UPDATE questions SET views=views+1 WHERE id=?')->execute([$id]);
        $row['tags']=$this->tags($id);return $row;
    }
    public function tags(int $id): array {
        $s=$this->db->prepare('SELECT t.name FROM tags t JOIN question_tags qt ON qt.tag_id=t.id WHERE qt.question_id=? ORDER BY t.name');
        $s->execute([$id]);return array_column($s->fetchAll(),'name');
    }
    public function create(int $userId,string $title,string $body,string $language,array $tags): int {
        $this->db->beginTransaction();
        try {
            $s=$this->db->prepare('INSERT INTO questions(user_id,title,body,language) VALUES(?,?,?,?)');
            $s->execute([$userId,$title,$body,$language]);$id=(int)$this->db->lastInsertId();
            foreach(array_unique($tags) as $name){
                $name=mb_substr(trim((string)$name),0,100);if($name==='')continue;
                $find=$this->db->prepare('SELECT id FROM tags WHERE name=?');$find->execute([$name]);$tagId=$find->fetchColumn();
                if(!$tagId){$ins=$this->db->prepare('INSERT INTO tags(name) VALUES(?)');$ins->execute([$name]);$tagId=$this->db->lastInsertId();}
                $link=$this->db->prepare('INSERT IGNORE INTO question_tags(question_id,tag_id) VALUES(?,?)');$link->execute([$id,$tagId]);
            }
            $this->db->commit();return $id;
        } catch(\Throwable $e){if($this->db->inTransaction())$this->db->rollBack();throw $e;}
    }
}
