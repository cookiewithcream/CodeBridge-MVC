<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\UserModel;
final class AuthController extends Controller
{
    private UserModel $users;
    public function __construct(){ $this->users=new UserModel(\db()); }
    public function register(): void {
        $this->method(['POST']);$d=$this->input();
        $name=trim((string)($d['full_name']??$d['name']??''));$email=strtolower(trim((string)($d['email']??'')));$password=$d['password']??'';
        if($name===''||mb_strlen($name)>150||!filter_var($email,FILTER_VALIDATE_EMAIL)||!is_string($password)||strlen($password)<8||strlen($password)>72||!preg_match('/[A-Za-z]/',$password)||!preg_match('/[0-9]/',$password))
            Response::json(['status'=>'error','message'=>'Enter a valid name, email and password (8+ characters with letters and numbers).'],422);
        if($this->users->findByEmail($email))Response::json(['status'=>'error','message'=>'Email already registered.'],409);
        $id=$this->users->create($name,$email,password_hash($password,PASSWORD_DEFAULT));
        \rotateAppSession();$_SESSION=['pending_user_id'=>$id,'csrf_token'=>bin2hex(random_bytes(32)),'created_at'=>time(),'last_activity'=>time()];\setCsrfCookie();
        require_once __DIR__.'/../../config/mail.php';
        \sendVerifyCode(\db(),$id,$email);
        Response::json(['status'=>'success','requires_verification'=>true],201);
    }
    public function login(): void {
        $this->method(['POST']);$d=$this->input();
        $email=strtolower(trim((string)($d['email']??'')));$password=$d['password']??'';
        if(!filter_var($email,FILTER_VALIDATE_EMAIL)||!is_string($password)||$password==='')Response::json(['status'=>'error','message'=>'Valid email and password are required.'],422);
        $user=$this->users->findByEmail($email);
        if(!$user||!password_verify($password,$user['password']))Response::json(['status'=>'error','message'=>'Invalid email or password.'],401);
        if(!(int)$user['is_verified']){
            \rotateAppSession();$_SESSION=['pending_user_id'=>(int)$user['id'],'csrf_token'=>bin2hex(random_bytes(32)),'created_at'=>time(),'last_activity'=>time()];\setCsrfCookie();
            require_once __DIR__.'/../../config/mail.php';\sendVerifyCode(\db(),(int)$user['id'],$email);
            Response::json(['status'=>'verify','requires_verification'=>true]);
        }
        \rotateAppSession();\setCsrfCookie();$_SESSION['user_id']=(int)$user['id'];$_SESSION['user_role']=$user['role'];
        Response::json(['status'=>'success','message'=>'Login successful','user'=>['id'=>(int)$user['id'],'full_name'=>$user['full_name'],'email'=>$user['email'],'role'=>$user['role']]]);
    }
    public function logout(): void {
        $this->method(['POST']);$_SESSION=[];
        if(ini_get('session.use_cookies')){$p=session_get_cookie_params();setcookie(session_name(),'',time()-42000,$p['path'],$p['domain']??'',$p['secure'],$p['httponly']);}
        setcookie('cb_csrf','',time()-42000,'/');session_destroy();
        Response::json(['status'=>'success','message'=>'Logged out.']);
    }
}
