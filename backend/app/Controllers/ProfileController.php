<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\UserModel;
final class ProfileController extends Controller
{
    private UserModel $model;
    public function __construct(){ $this->model=new UserModel(\db()); }
    public function me(): void {
        $this->method(['GET']);$u=$this->model->findPublic($this->userId());
        if(!$u)Response::json(['status'=>'error','message'=>'User not found.'],404);
        unset($u['email']);Response::json(['status'=>'success','user'=>$u,'data'=>$u]);
    }
    public function update(): void {
        $this->method(['POST','PATCH']);$d=$this->input();$name=trim((string)($d['full_name']??''));$bio=trim((string)($d['bio']??''));
        if($name===''||mb_strlen($name)>150||mb_strlen($bio)>500)Response::json(['status'=>'error','message'=>'Enter a valid name and bio (maximum 500 characters).'],422);
        $this->model->updateProfile($this->userId(),$name,$bio);Response::json(['status'=>'success','message'=>'Profile updated successfully.','user'=>['full_name'=>$name,'bio'=>$bio]]);
    }
}
