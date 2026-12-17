<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\AnswerModel;
final class AnswerController extends Controller
{
    private AnswerModel $model;
    public function __construct(){ $this->model=new AnswerModel(\db()); }
    public function handle(): void {
        $this->method(['GET','POST']);
        if($_SERVER['REQUEST_METHOD']==='GET'){
            $id=filter_var($_GET['question_id']??null,FILTER_VALIDATE_INT);
            if(!$id||$id<1)Response::json(['status'=>'error','message'=>'Invalid question ID.'],400);
            $rows=$this->model->all((int)$id);Response::json(['status'=>'success','answers'=>$rows,'data'=>$rows]);
        }
        $d=$this->input();$id=filter_var($d['question_id']??null,FILTER_VALIDATE_INT);$body=trim((string)($d['body']??''));
        if(!$id||$id<1||mb_strlen($body)<5)Response::json(['status'=>'error','message'=>'Provide a valid question ID and an answer of at least 5 characters.'],422);
        $q=\db()->prepare('SELECT user_id FROM questions WHERE id=?');$q->execute([$id]);$owner=$q->fetchColumn();
        if(!$owner)Response::json(['status'=>'error','message'=>'Question not found.'],404);
        $uid=$this->userId();$answerId=$this->model->create((int)$id,$uid,$body);
        if((int)$owner!==$uid){$n=\db()->prepare("INSERT INTO notifications(user_id,actor_id,question_id,answer_id,type,message) VALUES(?,?,?,?,'answer','answered your question.')");$n->execute([(int)$owner,$uid,(int)$id,$answerId]);}
        $s=\db()->prepare('SELECT a.id,a.question_id,a.user_id,a.body,a.created_at,u.full_name FROM answers a JOIN users u ON u.id=a.user_id WHERE a.id=?');$s->execute([$answerId]);
        Response::json(['status'=>'success','message'=>'Answer posted successfully.','answer'=>$s->fetch()],201);
    }
}
