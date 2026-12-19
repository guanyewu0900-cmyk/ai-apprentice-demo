import json
import os
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from sources import local, BANK

ROOT=Path(__file__).resolve().parent
MODEL=os.getenv("APPRENTICE_MODEL","gpt-4.1")
CHAT_URL="https://api.chatanywhere.tech/v1/chat/completions"

from time import monotonic
from collections import deque
from threading import Lock

calls=deque()
call_lock=Lock()

def credential():
    return "Render environment",os.environ.get("CHATANYWHERE_API_KEY","").strip()

def limit_calls():
    with call_lock:
        now=monotonic()
        while calls and calls[0] <= now-60:
            calls.popleft()
        if len(calls)>=12:
            raise ValueError("Demo is busy. Please wait a minute before trying again.")
        calls.append(now)

def ask(en,task,data):
    source,key=credential()
    if not key:
        raise ValueError("Live replies are not configured for this demo.")
    if not key.isascii() or any(c.isspace() for c in key):
        raise ValueError(f"Put only the key on one line in {source}.")
    prompt=task+(" Respond ONLY in natural English. Do not mix languages.")+" Return a JSON object only."
    body={"model":MODEL,"max_tokens":1000,"response_format":{"type":"json_object"},"messages":[
        {"role":"system","content":prompt},{"role":"user","content":json.dumps(data,ensure_ascii=False)}]}
    if len(body["messages"][1]["content"])>16000: raise ValueError("Please shorten the example or start a new conversation.")
    limit_calls()
    req=Request(CHAT_URL,json.dumps(body).encode(),
                {"Content-Type":"application/json","Authorization":"Bearer "+key})
    try:
        with urlopen(req,timeout=75) as r:
            result=json.loads(json.load(r)["choices"][0]["message"]["content"])
            if not isinstance(result,dict): raise ValueError()
            return result
    except HTTPError as e:
        raise ValueError(f"ChatAnywhere HTTP {e.code}. Check {source}, model and balance.") from e
    except OSError as e:
        raise ValueError("Cannot reach the model. Check your connection.") from e
    except (KeyError,IndexError,ValueError,TypeError) as e:
        raise ValueError("Incomplete model reply. Please retry.") from e

def abstracts(query):
    params=urlencode(dict(search=query,per_page=7,select="title,doi,id,abstract_inverted_index"))
    try:
        with urlopen("https://api.openalex.org/works?"+params,timeout=12) as response:
            papers=json.load(response)["results"]
        hits=[]
        for p in papers:
            inv=p.get("abstract_inverted_index") or {}
            text=" ".join(w for i,w in sorted((i,w) for w,pos in inv.items() for i in pos))
            if text and p.get("title"):
                hits.append(dict(title=p["title"],url=p["doi"] or p["id"],abstract=text[:2100]))
        return hits[:4]
    except (OSError,KeyError,ValueError):
        return []

def fields(obj,names,en):
    if not isinstance(obj,dict) or not all(isinstance(obj.get(k),str) and obj[k].strip() for k in names):
        raise ValueError("Incomplete response. Try again.")
    return {k:obj[k].strip() for k in names}

def research(topic,en):
    entry=local(topic,en)
    documents=[]
    if entry:
        documents.append(dict(entry["source"],abstract=entry["idea"]))
        english=next(b[0] for b in BANK if b[3]==entry["source"]["url"])
        documents.extend(abstracts("students misconceptions "+english))
    else:
        query=ask(en,"Translate the school physics topic to 2–5 English search terms for a physics education database. Return {query: English physics topic only}.",topic)
        documents=abstracts("students misconceptions "+fields(query,["query"],en)["query"])
    out=ask(en,"""Design two distinct secondary school physics misconceptions in English.
Return {items:[{idea,question,correct,sourceIndex,evidence}]}. Use first-person novice language for the incorrect idea and reason.
Write a short contextual question without revealing the answer, plus an accurate teacher explanation with conditions.
Only when the supplied material explicitly documents the misconception, use its zero-based index and a verbatim excerpt of up to 20 words. Otherwise use -1 and an empty string. Do not invent references.""",dict(topic=topic,materials=documents))
    choices=[]
    for candidate in out.get("items",[])[:3]:
        item=fields(candidate,["idea","question","correct"],en)
        idx,quote=candidate.get("sourceIndex"),candidate.get("evidence","")
        if isinstance(idx,int) and 0<=idx<len(documents) and isinstance(quote,str) and len(quote.strip())>=8 and quote in documents[idx]["abstract"]:
            doc=documents[idx]
            item["source"]=dict(title=doc["title"],url=doc["url"],kind=doc.get("kind","paper"),quote=quote)
        choices.append(item)
    if not choices: raise ValueError("No suggestions. Try a more specific topic.")
    if entry and not any(c.get("source") for c in choices): choices.insert(0,entry)
    return dict(items=choices,papers=[dict(title=d["title"],url=d["url"]) for d in documents],library=bool(entry))

def prepare(topic,idea,en):
    result=ask(en,"Create a short classroom question that does not reveal the answer and an accurate teacher explanation with assumptions. Keep the given misconception unchanged. Return {question,correct}.",dict(topic=topic,idea=idea))
    return fields(result,["question","correct"],en)

def learner_prompt(cfg,stage):
    en=cfg["lang"]=="en"
    role = ("""Speak only English as the young beginner in profile. In turns, ai is you and student is the classmate teaching you.
Return {"text":"your own short reply"}. Never write the classmate's lines, labels, stage directions or a lesson.
Sound like a kid chatting after school. React to what your friend actually said, not what you hoped to hear.
Your idea is your original hunch. You can change your mind. private_reference is for checking consistency only. Don't teach from it.
One sticking point per reply. Keep it under 45 words. No quizzes, praise, grading or invented observations.""")
    if stage=="start":
        direction=("You already said hello. React to one detail in the question. Say why your original hunch seems so obvious to you and end with one incredulous question. Use only the given facts. For the truck and car, stick to weight and who pushes harder. Save motion and experiments for later.")
    elif stage=="reflect":
        direction=("The three rounds are over. In one or two short sentences say what clicked for you, or what still bothers you. Use only what your friend actually explained. No new questions, formulas or predictions. Do not endorse a mistake.")
    elif stage=="continue":
        direction=("Chat freely about the last remark. Remember what you already understood. Do not restart the lesson.")
    elif stage=="ask":
        direction=("First follow-up. If your friend only cites a rule, say what still seems so strange to you, then ask one concrete question. If they agree or are unsure, wonder how you could find out together. Don't assume they disagree. ")
        probe=cfg["probe"]
        if probe in ("Ask about an observation",):
            direction+=("Ask how you could see or test their claim. Let your friend suggest the equipment. Only ask about a reading if they mentioned a device.")
        elif probe in ("Ask about a familiar example",):
            direction+=("Ask about one familiar everyday example related to their explanation.")
        elif probe in ("Change one condition",):
            direction+=("Change just one condition in the situation and ask what would happen.")
        else:
            direction+=("Ask why, focusing on one missing link.")
    else:
        direction=("Last follow-up. Pick up a specific phrase, prediction or correction from the latest reply. Ask why it fits what you would see. If your friend is stuck, share that uncertainty and ask something simpler. If they already resolved it, try your idea in a slightly different situation. No repeated questions.")
    if stage in ("ask","deepen") and ("truck" in cfg["question"].lower()):
        direction+=("""
Picture the first instant of contact: both vehicles are still moving, the car slows down a lot and the truck slows only slightly. That is all you see.
Match the latest reply. Use the examples for tone only. Ask exactly ONE question in at most two sentences.""")
        if stage=="ask" and cfg["probe"] in ("Ask about an observation",):
            direction+=("""
If they just quote the law: "I still don't get it. If the car slows down so much more, how could we test whether they push just as hard?"
If they agree with you: "Yeah, it sure looks that way. How could we actually check which one pushes harder?"
If they already offered a test, ask about their test instead.""")
        if stage=="deepen":
            direction+=("""
If they predict equal force magnitudes but haven't explained the motion, focus on the gap between force and motion: "Whoa, if both sensors show equally strong pushes, why does the lighter cart slow down so much more?"
If they are still guessing, pick up on their guess and ask how you could check it together. Don't assume they mentioned a test or that they changed their mind.""")
    return role+"\n"+direction

def talk(cfg,turns,stage):
    en=cfg["lang"]=="en"
    details={k:cfg[k] for k in ("topic","question","name","age","gender","level","tone","probe","idea")}
    if stage=="judge":
        explanations=[t["text"] for t in turns if t["role"]=="student"]
        obj=ask(en,"""Choose a clause from the explanations for the student to compare with the reference. Prefer a point that needs work. Return {quote,focus}. Quote an exact clause, unchanged. For focus use reason (missing reasoning), test (observable evidence), or transfer (new conditions). No verdict.""",
                dict(question=cfg["question"],reference=cfg["correct"],explanations=explanations))
        quote=obj.get("quote")
        if not isinstance(quote,str) or len(quote)<5 or not any(quote in s for s in explanations):
            quote=explanations[-1]
        prompts={
            "reason":("Compare the reference with your explanation. Can you make the reasoning explicit?",),
            "test":("What observation could test your explanation?",),
            "transfer":("Would your explanation still work if you changed one condition?",)}
        return dict(quote=quote,reference=cfg["correct"],prompt=prompts.get(obj.get("focus"),prompts["reason"])[0])
    if stage in ("reflect","continue"): details["private_reference"]=cfg["correct"]
    result=ask(en,learner_prompt(cfg,stage),dict(profile=details,turns=turns))
    return fields(result,["text"],en)
