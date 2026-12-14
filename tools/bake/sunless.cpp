// Offline diffuse and occlusion baker for the station. One-time cost only:
// no ray traversal code or floating-point baking grids ship to the phone.
#include <algorithm>
#include <vector>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <chrono>
#include <string>
using namespace std;
constexpr int N=2048;
constexpr float eps=.0005f;
struct V {
 float x,y,z;
 float operator[](int i)const {return i==0?x:(i==1?y:z);}
 V operator*(float f)const{return {x*f,y*f,z*f};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
 V unit()const{return *this*(1.f/sqrtf(max(dot(*this),1.e-12f)));}
};
V sm(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V lg(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Chart {V a,b,c,n; float finish,quad,x,y,w,h;};
struct Face {V a,u,v,center;};
struct Node {V lo,hi;int begin,end,left=-1,right=-1,axis;};
vector<Face> triangles;
vector<Node> nodes;
void add(V a,V b,V c){
 auto n=(b-a).cross(c-a);
 if(n.dot(n)>1.e-15f) triangles.push_back({a,b-a,c-a,(a+b+c)*(1.f/3.f)});
}
int build(int a,int b){
 int id=nodes.size(); nodes.emplace_back(); V lo={1.e5f,1.e5f,1.e5f},hi=lo*(-1);
 V lower=lo,upper=hi;
 for(int i=a;i<b;i++){
  auto &f=triangles[i]; V p=f.a,q=p+f.u,r=p+f.v;
  lo=sm(lo,sm(p,sm(q,r)));hi=lg(hi,lg(p,lg(q,r)));
  lower=sm(lower,f.center);upper=lg(upper,f.center);
 }
 nodes[id]={lo,hi,a,b};
 if(b-a<=7)return id;
 V s=upper-lower;
 int axis=s.x>s.y?0:1;if(s.z>s[axis])axis=2;
 int mid=(a+b)/2;
 nth_element(triangles.begin()+a,triangles.begin()+mid,triangles.begin()+b,
  [axis](const Face&x,const Face&y){return x.center[axis]<y.center[axis];});
 int l=build(a,mid),r=build(mid,b);
 nodes[id].left=l;nodes[id].right=r;nodes[id].axis=axis;
 return id;
}
float cast(V p,V d,float extent,bool any=false) {
 V inv={1.f/(d.x+1.e-17f),1.f/(d.y+1.e-17f),1.f/(d.z+1.e-17f)};
 int stack[64],k=1; stack[0]=0;
 while(k){
  const auto &b=nodes[stack[--k]];
  V u=(b.lo-p)*inv,v=(b.hi-p)*inv;
  V a1=sm(u,v),a2=lg(u,v);
  if(max(max(a1.x,a1.y),max(a1.z,eps))>min(min(a2.x,a2.y),min(a2.z,extent)))continue;
  if(b.left>=0){
    if(d[b.axis]>0) {stack[k++]=b.right;stack[k++]=b.left;}
    else {stack[k++]=b.left;stack[k++]=b.right;}
    continue;
  }
  for(int i=b.begin;i<b.end;i++){
    const Face&f=triangles[i];
    V h=d.cross(f.v);float det=f.u.dot(h);
    if(fabs(det)<1.e-10f)continue;
    V s=p-f.a;float a=s.dot(h)/det;
    if(a<0||a>1)continue;
    V q=s.cross(f.u);float t=d.dot(q)/det;
    if(t<0||a+t>1)continue;
    float z=f.v.dot(q)/det;
    if(z>eps && z<extent){if(any)return z;extent=z;}
  }
 }
 return extent;
}
float rnd(uint32_t &s){s^=s<<13;s^=s>>17;s^=s<<5;return s*(1.f/4294967296.f);}
struct Light { V p; float watts,fall; };
vector<Light> lights;
void arrange(){
  // Filament lamps are located just beyond the frosted lower domes.
  for(int x=-12;x<=12;x+=8) {
    for(int j=-2;j<=2;j+=2)lights.push_back({{float(x+j),2.636f,0},3.05f,6.f});
    for(float j:{-2.953f,-.647f})for(float side:{-1.f,1.f})
      lights.push_back({{x+j,2.49f,side*2.102f},1.32f,2.9f});
  }
  for(V v:{V{-9.605f,1.36f,-1.039f},V{-3.855f,1.36f,-1.039f},V{-14.13f,1.36f,12.226f}})
    lights.push_back({v,1.43f,2.02f});
  for(float z:{-1.531f,1.531f})for(V p:{V{0,3.76f,10},V{-13,2.77f,10},V{13,2.77f,10},V{0,2.77f,-10}})
    lights.push_back({p+V{0,0,z},7.28f,6.f});
  for(int x=-12;x<=12;x+=8)lights.push_back({{float(x),2.943f,5.816f},2.89f,4.6f});
}
V sun=V{.81f,.52f,.43f}.unit();
V sky={.38f,.49f,.62f};
V amber={1.f,.54f,.188f};
constexpr float PI=3.14159265f;
V sample(V p,V n,uint32_t& seed,int samples,float alloy) {
 if(alloy<0)return {3.02f,2.72f,2.24f};
 auto tangent=(fabsf(n.y)>.92f?V{0,0,1}:V{0,1,0}).cross(n).unit();
 auto bitangent=n.cross(tangent);
 p=p+n*.0015f;
 float angle=2*PI*rnd(seed),horizon=0,open=0,occ=0,s=0;
 int nSun=samples>16?4:1;
 for(int i=0;i<samples;i++){
   float z=(i+.42f)/samples, r=sqrtf(1-z); angle+=2.39996323f;
   V d=(tangent*cosf(angle)+bitangent*sinf(angle))*r+n*sqrtf(z);
   float hit=cast(p,d,4.5f);
   horizon+=max(d.y,0.f)*min(1.f,.27f*hit);
   open+=min(1.f,.63f*hit);
   occ+=min(1.f,hit*4.5f);
   if(i<nSun && n.dot(sun)>0){
     V sd=sun+V{rnd(seed)-.5f,rnd(seed)-.5f,rnd(seed)-.5f}*.024f;
     s+=cast(p,sd,35.f,true)>=35.f ? 1.f/nSun:0;
   }
 }
 occ/=samples;open/=samples;horizon/=samples;
 V result=V{.107f,.099f,.086f}*(.19f+.81f*occ)+sky*(.25f*open+.94f*horizon+.08f*occ)
       +V{.22f,.122f,.061f}*(occ*(.7f-.44f*n.y))
       +V{2.33f,1.55f,.79f}*(s*max(n.dot(sun),0.f));
 float amberSum=0;
 for(const auto& l:lights){
    V L=l.p-p;float ds=L.dot(L),cosine=n.dot(L);
    if(ds>l.fall*l.fall||cosine<=0 || ds<.0001f)continue;
    float len=sqrtf(ds);cosine/=len;
    // A dim indirect term is retained in the penumbra.
    float energy=l.watts*cosine/(.544f+ds)*(1.f-len/l.fall);
    if(energy<.004f)continue;
    float visibility=cast(p,L*(1/len),max(.009f,len-.108f),true)>=len-.109f?1.f:.067f;
    amberSum+=energy*visibility;
 }
 return result+amber*(amberSum*(.38f+.62f*occ));
}
inline unsigned char ch(float v){return (unsigned char)roundf(clamp(sqrtf(v)*142.f,0.f,255.f));}
int main(int argc,char**argv) {
 string prefix=argv[1]; auto in=fopen((prefix+".src").c_str(),"rb"); if(!in)return 3;
 const int samples=argc>2?max(1,atoi(argv[2])):20;
 vector<Chart> charts; Chart c;size_t count=0;
 while(fread(&c,sizeof(c),1,in)){
  charts.push_back(c);count+=int(c.w*c.h);
  if(c.finish<0 || max(abs(c.a.x),abs(c.a.z))>32)continue;
  add(c.a,c.b,c.c);if(c.quad)add(c.b,c.b+c.c-c.a,c.c);
 }
 fclose(in);build(0,triangles.size());arrange();
 fprintf(stderr,"Ray tracing %zu luxels, %zu static triangles, %d samples\n",count,triangles.size(),samples);
 vector<unsigned char> data(N*N*3,0);
 auto st=chrono::steady_clock::now();
 #pragma omp parallel for schedule(dynamic,16)
 for (int j=0;j<(int)charts.size();j++) {
    const Chart& c=charts[j];
    V normal=c.quad?c.n:(c.b-c.a).cross(c.c-c.a).unit();
    if(normal.dot(c.n)<0)normal=normal*(-1);
    for(int y=0;y<c.h;y++)for(int x=0;x<c.w;x++){
      float r=c.quad?(x+.5f)/c.w:1.f/3.f,t=c.quad?(y+.5f)/c.h:1.f/3.f;
      V p=c.a+(c.c-c.a)*r+(c.b-c.a)*t;
      int i=(int(c.y)+y)*N+x+int(c.x);
      uint32_t seed=(i+1)*234572183u;
      V v=sample(p,normal,seed,samples,c.finish);
      data[3*i]=ch(v.x);data[3*i+1]=ch(v.y);data[3*i+2]=ch(v.z);
    }
 }
 // Denoise each chart separately; adjacent islands often face away from one
 // another. Preserve penumbra and contact edges via an edge-stopping weight.
 auto raw=data;
 for(const auto& c:charts){
  if(c.w*c.h<4)continue;
  for(int y=0;y<c.h;y++)for(int x=0;x<c.w;x++){
    int ix=3*((int(c.y)+y)*N+x+int(c.x));
    for(int q=0;q<3;q++){
      float value=0,weight=0;
      for(int j=max(0,y-1);j<=min(int(c.h)-1,y+1);j++)for(int i=max(0,x-1);i<=min(int(c.w)-1,x+1);i++){
        int k=3*((int(c.y)+j)*N+i+int(c.x));
        float d=(raw[k+q]-raw[ix+q])*.042f;
        float w=((i==x&&j==y)?2.25f:1.f)/(1.f+d*d);
        value+=raw[k+q]*w;weight+=w;
      }
      data[ix+q]=roundf(value/weight);
    }
  }
 }
 auto out=fopen((prefix+".rgb").c_str(),"wb");
 fwrite(data.data(),1,data.size(),out);fclose(out);
 fprintf(stderr,"Ray tracing done: %.2fs\n",chrono::duration<double>(chrono::steady_clock::now()-st).count());
}
