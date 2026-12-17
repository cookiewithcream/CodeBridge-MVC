<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\QuestionModel;
final class QuestionController extends Controller
{
    private QuestionModel $model;
    public function __construct(){ $this->model=new QuestionModel(\db()); }
    public function index(): void {
        $this->method(['GET','POST']);
        if($_SERVER['REQUEST_METHOD']==='GET'){
            $rows=$this->model->all(['q'=>trim((string)($_GET['q']??'')),'language'=>(string)($_GET['language']??'all'),'sort'=>(string)($_GET['sort']??'newest')]);
            Response::json(['status'=>'success','questions'=>$rows,'data'=>$rows]);
        }
        $d=$this->input();$title=trim((string)($d['title']??''));$body=trim((string)($d['body']??''));$lang=(string)($d['language']??'en');$tags=$d['tags']??[];
        if($title===''||mb_strlen($title)<12||mb_strlen($title)>220||mb_strlen($body)<20)Response::json(['status'=>'error','message'=>'Please enter a valid title and question details.'],422);
        if(!in_array($lang,['en','ar'],true))$lang='en';
        if(is_string($tags))$tags=explode(',',$tags);if(!is_array($tags))$tags=[];
        $id=$this->model->create($this->userId(),$title,$body,$lang,$tags);
        Response::json(['status'=>'success','message'=>'Question published successfully.','question_id'=>$id],201);
    }
    public function show(): void {
        $this->method(['GET']);$id=filter_var($_GET['id']??null,FILTER_VALIDATE_INT);
        if(!$id||$id<1)Response::json(['status'=>'error','message'=>'Invalid question ID.'],400);
        $q=$this->model->find((int)$id);if(!$q)Response::json(['status'=>'error','message'=>'Question not found.'],404);
        Response::json(['status'=>'success','question'=>$q,'data'=>$q]);
    }
}
